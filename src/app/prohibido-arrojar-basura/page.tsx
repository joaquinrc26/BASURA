import type { Metadata } from "next";
import { ProductBrowser } from "@/components/product-browser";
import { getPublishedProducts } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { getSiteContent } from "@/lib/site-content-data";
import { getDiscounts } from "@/lib/discounts-data";

export const metadata: Metadata = {
  title: "Prohibido arrojar basura",
  description: "La cápsula Prohibido arrojar basura de BASURA.",
};
export const dynamic = "force-dynamic";

export default async function ProhibidoPage() {
  const [products, categories, content, discounts] = await Promise.all([
    process.env.DATABASE_URL ? getPublishedProducts("prohibido") : [],
    process.env.DATABASE_URL
      ? prisma.category.findMany({
          where: { isActive: true },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : [],
    getSiteContent(),
    getDiscounts(),
  ]);

  return (
    <section className="wrap">
      <header className="page-intro">
        <p className="eyebrow">{content.prohibidoEyebrow}</p>
        <h1>{content.prohibidoTitle}</h1>
        <p>{content.prohibidoDescription}</p>
      </header>
      <ProductBrowser products={products} categories={categories} configured={Boolean(process.env.DATABASE_URL)} discounts={Object.fromEntries(discounts.automatic.map(({ productId, percent }) => [productId, percent]))} />
    </section>
  );
}
