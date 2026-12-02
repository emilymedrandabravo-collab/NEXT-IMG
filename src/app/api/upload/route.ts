import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return Response.json({ error: "Falta configurar BLOB_READ_WRITE_TOKEN." }, { status: 503 });
  try {
    const body = await request.json() as HandleUploadBody;
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => ({ allowedContentTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"], maximumSizeInBytes: 5 * 1024 * 1024 }),
      onUploadCompleted: async () => {},
    });
    return Response.json(jsonResponse);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo preparar la subida." }, { status: 400 });
  }
}
