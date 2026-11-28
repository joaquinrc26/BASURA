"use client";

import { useEffect, useRef, useState } from "react";
import type { SectionedGallery } from "@/lib/gallery";

export function EditorialGallery({ sections }: { sections: SectionedGallery["sections"] }) {
  const [active, setActive] = useState<{ url: string; alt: string } | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (active && dialog && !dialog.open) dialog.showModal();
    if (!active && dialog?.open) dialog.close();
  }, [active]);

  return (
    <>
      {sections.map((section) => (
        <section className="gallery-public-section" key={section.id}>
          <h2>{section.title}</h2>
          {section.images.length ? <div className="product-grid editorial-gallery">
            {section.images.map((image) => (
              <figure key={image.publicId}>
                <button type="button" className="editorial-gallery-zoom" onClick={() => setActive(image)} aria-label={`Ampliar ${image.alt}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image.url} alt={image.alt} loading="lazy" />
                </button>
                <figcaption>{image.alt}</figcaption>
              </figure>
            ))}
          </div> : <p>Pronto compartiremos fotos acá.</p>}
        </section>
      ))}
      {active && <dialog ref={dialogRef} className="image-lightbox" aria-label="Foto ampliada" onClose={() => setActive(null)}
        onCancel={(event) => { event.preventDefault(); setActive(null); }}
        onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); setActive(null); } }}
        onClick={(event) => { if (event.target === event.currentTarget) setActive(null); }}>
        <button className="cart-close lightbox-close" onClick={() => setActive(null)} aria-label="Cerrar foto ampliada">✕</button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={active.url} alt={active.alt} />
      </dialog>}
    </>
  );
}
