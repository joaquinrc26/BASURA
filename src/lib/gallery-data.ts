import { prisma } from "@/lib/db";
import { defaultGallery, gallerySchema } from "@/lib/gallery";

export async function getGallery() {
  if (!process.env.DATABASE_URL) return defaultGallery;
  const saved = await prisma.siteContent.findUnique({ where: { id: "gallery" }, select: { content: true } });
  return saved ? gallerySchema.parse(saved.content) : defaultGallery;
}
