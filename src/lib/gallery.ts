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

const gallerySectionSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,80}$/),
  title: z.string().trim().min(2).max(100),
  images: z.array(galleryImageSchema).max(30),
});

export const sectionedGallerySchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500),
  sections: z.array(gallerySectionSchema).max(20),
}).superRefine((gallery, ctx) => {
  const ids = gallery.sections.map((section) => section.id);
  const imageIds = gallery.sections.flatMap((section) => section.images.map((image) => image.publicId));
  if (new Set(ids).size !== ids.length || new Set(imageIds).size !== imageIds.length) {
    ctx.addIssue({ code: "custom", message: "No se pueden repetir apartados ni fotos." });
  }
});

export type SectionedGallery = z.infer<typeof sectionedGallerySchema>;

export function parseSectionedGallery(value: unknown): SectionedGallery {
  const current = sectionedGallerySchema.safeParse(value);
  if (current.success) return current.data;
  const legacy = gallerySchema.parse(value);
  return {
    title: legacy.title,
    description: legacy.description,
    sections: [
      ...(legacy.images.length ? [{ id: "anteriores", title: "FOTOS ANTERIORES", images: legacy.images }] : []),
      { id: "capsula-1", title: "SESIÓN DE FOTOS CÁPSULA 1", images: [] },
      { id: "capsula-2", title: "SESIÓN DE FOTOS CÁPSULA 2", images: [] },
      { id: "desfile", title: "SESIÓN DE FOTOS DESFILE", images: [] },
    ],
  };
}

export const firstShowGallerySchema = gallerySchema.extend({
  images: z.array(galleryImageSchema.extend({
    publicId: z.string().regex(/^basura\/primer-desfile\/[a-f0-9-]{36}$/),
  })).max(30).refine(
    (images) => new Set(images.map((image) => image.publicId)).size === images.length,
    "No se puede repetir una foto.",
  ),
});
