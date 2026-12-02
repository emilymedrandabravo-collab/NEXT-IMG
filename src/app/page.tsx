import { Gallery } from "@/components/gallery";
import { getDatabase } from "@/lib/db";
import type { GalleryImage } from "@/lib/gallery";

export const dynamic = "force-dynamic";

export default async function Home() {
  let images: GalleryImage[] = [];
  let databaseError = "";
  try {
    const sql = getDatabase();
    const rows = await sql<{ id: string; title: string; description: string; image_url: string; created_at: Date }[]>`
      select id, title, description, image_url, created_at from public.gallery_images order by created_at desc
    `;
    images = rows.map((row) => ({ id: row.id, title: row.title, description: row.description, imageUrl: row.image_url, createdAt: row.created_at.toISOString() }));
  } catch (error) {
    databaseError = error instanceof Error ? error.message : "No se pudo conectar con PostgreSQL.";
  }
  return <Gallery initialImages={images} databaseError={databaseError} />;
}
