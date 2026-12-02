import { del, get } from "@vercel/blob";
import { galleryInputSchema, isPrivateVercelBlobUrl, isVercelBlobUrl } from "@/lib/gallery";
import { getDatabase } from "@/lib/db";

export const runtime = "nodejs";
type RouteContext = { params: Promise<{ id: string }> };
const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

export async function GET(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!isUuid(id)) return Response.json({ error: "Identificador no v?lido." }, { status: 400 });

  try {
    const sql = getDatabase();
    const [image] = await sql<{ image_url: string }[]>`
      select image_url from public.gallery_images where id = ${id}
    `;
    if (!image) return Response.json({ error: "La imagen no existe." }, { status: 404 });
    if (!isVercelBlobUrl(image.image_url)) {
      return Response.json({ error: "La URL de imagen almacenada no es v?lida." }, { status: 500 });
    }

    const blob = await get(image.image_url, {
      access: isPrivateVercelBlobUrl(image.image_url) ? "private" : "public",
    });
    if (!blob || blob.statusCode !== 200) {
      return Response.json({ error: "No se pudo encontrar el archivo de imagen." }, { status: 404 });
    }
    if (!blob.blob.contentType.startsWith("image/")) {
      return Response.json({ error: "El archivo almacenado no es una imagen." }, { status: 415 });
    }

    return new Response(blob.stream, {
      headers: {
        "Content-Type": blob.blob.contentType,
        "Content-Length": String(blob.blob.size),
        "Cache-Control": "public, max-age=0, must-revalidate",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo cargar la imagen.";
    return Response.json({ error: message }, { status: 502 });
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!isUuid(id)) return Response.json({ error: "Identificador no válido." }, { status: 400 });
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: "El cuerpo de la solicitud no es JSON válido." }, { status: 400 }); }
  const parsed = galleryInputSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Datos no válidos." }, { status: 400 });
  try {
    const sql = getDatabase();
    const [image] = await sql<{ id: string; title: string; description: string; image_url: string; created_at: Date; previous_image_url: string }[]>`
      with previous as (select image_url from public.gallery_images where id = ${id}),
      updated as (
        update public.gallery_images set title = ${parsed.data.title}, description = ${parsed.data.description}, image_url = ${parsed.data.imageUrl}, updated_at = now()
        where id = ${id} returning id, title, description, image_url, created_at
      )
      select updated.*, previous.image_url as previous_image_url from updated cross join previous
    `;
    if (!image) return Response.json({ error: "La imagen no existe." }, { status: 404 });
    let warning: string | undefined;
    if (image.previous_image_url !== image.image_url && isVercelBlobUrl(image.previous_image_url)) {
      try { await del(image.previous_image_url); } catch (error) {
        console.error("No se pudo borrar la versión anterior de Vercel Blob:", error instanceof Error ? error.message : "Error desconocido");
        warning = "Los cambios se guardaron, pero no se pudo borrar la imagen anterior de Vercel Blob.";
      }
    }
    return Response.json({ id: image.id, title: image.title, description: image.description, imageUrl: image.image_url, createdAt: image.created_at.toISOString(), warning });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo actualizar la imagen." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!isUuid(id)) return Response.json({ error: "Identificador no válido." }, { status: 400 });
  try {
    const sql = getDatabase();
    const [image] = await sql<{ image_url: string }[]>`delete from public.gallery_images where id = ${id} returning image_url`;
    if (!image) return Response.json({ error: "La imagen no existe." }, { status: 404 });
    if (isVercelBlobUrl(image.image_url)) {
      try { await del(image.image_url); } catch (error) {
        console.error("La imagen se eliminó de PostgreSQL, pero no de Vercel Blob:", error instanceof Error ? error.message : "Error desconocido");
        return Response.json({ error: "El registro se eliminó, pero no se pudo borrar el archivo de Vercel Blob." }, { status: 502 });
      }
    }
    return new Response(null, { status: 204 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo eliminar la imagen." }, { status: 500 });
  }
}
