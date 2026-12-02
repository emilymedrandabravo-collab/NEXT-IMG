import { galleryInputSchema } from "@/lib/gallery";
import { getDatabase } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: "El cuerpo de la solicitud no es JSON válido." }, { status: 400 }); }
  const parsed = galleryInputSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Datos no válidos." }, { status: 400 });
  try {
    const sql = getDatabase();
    const [image] = await sql<{ id: string; title: string; description: string; image_url: string; created_at: Date }[]>`
      insert into public.gallery_images (title, description, image_url)
      values (${parsed.data.title}, ${parsed.data.description}, ${parsed.data.imageUrl})
      returning id, title, description, image_url, created_at
    `;
    return Response.json({ id: image.id, title: image.title, description: image.description, imageUrl: image.image_url, createdAt: image.created_at.toISOString() }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo guardar la imagen." }, { status: 500 });
  }
}
