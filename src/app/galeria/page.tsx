import type { Metadata } from "next";
import { getGallery } from "@/lib/gallery-data";

export const metadata: Metadata = { title: "Galería" };
export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const gallery = await getGallery();
  return (
    <section className="wrap">
      <header className="page-intro">
        <p className="eyebrow">BASURA / ARCHIVO VISUAL</p>
        <h1>{gallery.title}</h1>
        {gallery.description && <p>{gallery.description}</p>}
      </header>
      {gallery.images.length ? (
        <div className="product-grid editorial-gallery">
          {gallery.images.map((image) => (
            <figure key={image.publicId}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt={image.alt} loading="lazy" />
              <figcaption>{image.alt}</figcaption>
            </figure>
          ))}
        </div>
      ) : <p className="editorial-gallery">Pronto compartiremos fotos acá.</p>}
    </section>
  );
}
