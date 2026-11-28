import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { redirect } from "next/navigation";
import { ProductPurchase } from "@/components/product-purchase";
import { ProductCard } from "@/components/product-card";
import { ProductGallery } from "@/components/product-gallery";
import { ProductPrice } from "@/components/product-price";
import { getProductBySlug, getPublishedProducts } from "@/lib/catalog";
import { getDiscounts } from "@/lib/discounts-data";
import { capsules, isCapsule, productPath, type Capsule } from "@/lib/capsules";

type Props = { params: Promise<{ slug: string }> };

export async function productMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Prenda no encontrada" };
  return {
    title: product.name,
    description: product.description,
    openGraph: {
      title: `${product.name} — BASURA`,
      description: product.description,
      images: product.images[0] ? [product.images[0].url] : [],
    },
  };
}

export async function ProductDetailPage({ params, capsule }: Props & { capsule: Capsule }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  if (!isCapsule(product.capsule)) throw new Error(`Cápsula desconocida: ${product.capsule}`);
  if (product.capsule !== capsule) redirect(productPath(product.capsule, product.slug));
  const discounts = await getDiscounts();

  const related = product.categoryId
    ? (await getPublishedProducts(product.capsule))
        .filter((candidate) => candidate.categoryId === product.categoryId && candidate.id !== product.id)
        .slice(0, 3)
    : [];

  const totalStock = product.variants.length
    ? product.variants.reduce((sum, variant) => sum + variant.stock, 0)
    : product.stock;

  return (
    <div className="wrap">
      <p className="breadcrumbs"><Link href={capsules[product.capsule].path}>{capsules[product.capsule].name.toLocaleUpperCase("es-AR")}</Link> / {product.name.toLocaleUpperCase("es-AR")}</p>
      <section className="product-detail">
        <ProductGallery images={product.images.map(({ url, alt }) => ({ url, alt }))} productName={product.name} />
        <div className="product-info">
          <p className="eyebrow">{product.category?.name ?? "PIEZA RECUPERADA"} / {totalStock === 1 ? "PIEZA ÚNICA" : `${totalStock} DISPONIBLES`}</p>
          <h1>{product.name}</h1>
          <p className="detail-price"><ProductPrice priceCents={product.priceCents} percent={discounts.automatic.find((entry) => entry.productId === product.id)?.percent ?? 0} /></p>
          <p className="detail-copy">{product.description}</p>
          {product.story && <div className="detail-story"><p className="eyebrow">HISTORIA DE ESTA INTERVENCIÓN</p>{product.story}</div>}
          {product.materials && <p className="detail-copy"><strong>MATERIALES:</strong> {product.materials}</p>}
          {product.care && <p className="detail-copy"><strong>CUIDADOS:</strong> {product.care}</p>}
          <ProductPurchase
            product={{
              id: product.id,
              slug: product.slug,
              name: product.name,
              priceCents: product.priceCents,
              stock: product.stock,
              imageUrl: product.images[0]?.url ?? null,
              variants: product.variants.map(({ id, name, stock }) => ({ id, name, stock })),
            }}
          />
          <p className="whatsapp-note">Tu selección no reserva la prenda ni confirma una venta. Disponibilidad, pago, entrega y envío se coordinan por WhatsApp.</p>
        </div>
      </section>
      {related.length > 0 && (
        <section className="related-section">
          <div className="section-heading"><h2>OTRAS VIDAS</h2><span className="eyebrow">MISMA CATEGORÍA</span></div>
          <div className="product-grid">{related.map((item) => <ProductCard key={item.id} product={item} discount={discounts.automatic.find((entry) => entry.productId === item.id)?.percent ?? 0} />)}</div>
        </section>
      )}
    </div>
  );
}
