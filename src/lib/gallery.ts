import { z } from "zod";

export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

export const galleryInputSchema = z.object({
  title: z.string().trim().min(1, "Escribe un título.").max(120, "El título no puede superar 120 caracteres."),
  description: z.string().trim().max(500, "La descripción no puede superar 500 caracteres."),
  imageUrl: z.string().url().refine(isVercelBlobUrl, "La imagen debe estar alojada en Vercel Blob."),
});

export type GalleryImage = { id: string; title: string; description: string; imageUrl: string; createdAt: string };

export function isVercelBlobUrl(value: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      (url.hostname.endsWith(".public.blob.vercel-storage.com") ||
        url.hostname.endsWith(".private.blob.vercel-storage.com"))
    );
  } catch {
    return false;
  }
}

export function isPrivateVercelBlobUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.endsWith(".private.blob.vercel-storage.com");
  } catch {
    return false;
  }
}
