import { prisma } from "@/lib/db";
import { defaultFirstShowGallery, defaultGallery, firstShowGallerySchema, parseSectionedGallery } from "@/lib/gallery";

export async function getGallery() {
  if (!process.env.DATABASE_URL) return parseSectionedGallery(defaultGallery);
  const saved = await prisma.siteContent.findUnique({ where: { id: "gallery" }, select: { content: true } });
  return parseSectionedGallery(saved ? saved.content : defaultGallery);
}

export async function getFirstShowGallery() {
  if (!process.env.DATABASE_URL) return defaultFirstShowGallery;
  const saved = await prisma.siteContent.findUnique({ where: { id: "first-show" }, select: { content: true } });
  return saved ? firstShowGallerySchema.parse(saved.content) : defaultFirstShowGallery;
}
