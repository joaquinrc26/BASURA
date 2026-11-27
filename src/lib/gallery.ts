import { z } from "zod";

export const galleryImageSchema = z.object({
  url: z.string().url(),
  publicId: z.string().regex(/^basura\/galeria\/[a-f0-9-]{36}$/),
  alt: z.string().trim().min(2).max(160),
});

export const gallerySchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500),
  images: z.array(galleryImageSchema).max(30).refine(
    (images) => new Set(images.map((image) => image.publicId)).size === images.length,
    "No se puede repetir una foto.",
  ),
});

export type Gallery = z.infer<typeof gallerySchema>;

export const defaultGallery: Gallery = { title: "GALERÍA", description: "", images: [] };
export const defaultFirstShowGallery: Gallery = { title: "PRIMER DESFILE", description: "", images: [] };

export const firstShowGallerySchema = gallerySchema.extend({
  images: z.array(galleryImageSchema.extend({
    publicId: z.string().regex(/^basura\/primer-desfile\/[a-f0-9-]{36}$/),
  })).max(30).refine(
    (images) => new Set(images.map((image) => image.publicId)).size === images.length,
    "No se puede repetir una foto.",
  ),
});
