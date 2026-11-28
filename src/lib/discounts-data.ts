import { prisma } from "@/lib/db";
import { defaultDiscounts, discountsSchema } from "@/lib/discounts";

export async function getDiscounts() {
  if (!process.env.DATABASE_URL) return defaultDiscounts;
  const saved = await prisma.siteContent.findUnique({ where: { id: "discounts" }, select: { content: true } });
  return saved ? discountsSchema.parse(saved.content) : defaultDiscounts;
}
