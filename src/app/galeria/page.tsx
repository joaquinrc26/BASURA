import type { Metadata } from "next";
import { getGallery } from "@/lib/gallery-data";
import { EditorialGallery } from "@/components/editorial-gallery";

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
      {gallery.sections.length ? <EditorialGallery sections={gallery.sections} /> : <p className="editorial-gallery">Pronto compartiremos fotos acá.</p>}
    </section>
  );
}
