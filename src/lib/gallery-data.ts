import { prisma } from "@/lib/db";
import { defaultFirstShowGallery, defaultGallery, firstShowGallerySchema, gallerySchema } from "@/lib/gallery";

export async function getGallery(kind: "gallery" | "first-show" = "gallery") {
  const fallback = kind === "first-show" ? defaultFirstShowGallery : defaultGallery;
  if (!process.env.DATABASE_URL) return fallback;
  const saved = await prisma.siteContent.findUnique({ where: { id: kind }, select: { content: true } });
  const schema = kind === "first-show" ? firstShowGallerySchema : gallerySchema;
  return saved ? schema.parse(saved.content) : fallback;
}
