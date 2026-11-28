"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import type { SectionedGallery } from "@/lib/gallery";

type Point = { x: number; y: number };

function distance(points: Point[]) {
  return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
}

export function EditorialGallery({ sections }: { sections: SectionedGallery["sections"] }) {
  const [active, setActive] = useState<{ url: string; alt: string } | null>(null);
  const [zoom, setZoom] = useState(1);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef(1);
  const pendingScroll = useRef<Point | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (active && dialog && !dialog.open) dialog.showModal();
    if (!active && dialog?.open) dialog.close();
  }, [active]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (stage && pendingScroll.current) {
      stage.scrollLeft = pendingScroll.current.x;
      stage.scrollTop = pendingScroll.current.y;
      pendingScroll.current = null;
    }
  }, [zoom]);

  function changeZoom(next: number) {
    const stage = stageRef.current;
    const previous = zoomRef.current;
    const value = Math.max(1, Math.min(4, next));
    if (!stage || value === previous) return;
    const centerX = ((pendingScroll.current?.x ?? stage.scrollLeft) + stage.clientWidth / 2) / previous;
    const centerY = ((pendingScroll.current?.y ?? stage.scrollTop) + stage.clientHeight / 2) / previous;
    pendingScroll.current = {
      x: centerX * value - stage.clientWidth / 2,
      y: centerY * value - stage.clientHeight / 2,
    };
    zoomRef.current = value;
    setZoom(value);
  }

  function startPointer(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...pointers.current.values()];
    if (points.length === 2) pinch.current = { distance: distance(points), zoom: zoomRef.current };
  }

  function movePointer(event: PointerEvent<HTMLDivElement>) {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...pointers.current.values()];
    if (points.length === 2 && pinch.current && pinch.current.distance > 0) {
      changeZoom(pinch.current.zoom * distance(points) / pinch.current.distance);
    } else if (points.length === 1 && zoomRef.current > 1) {
      event.currentTarget.scrollLeft -= event.clientX - previous.x;
      event.currentTarget.scrollTop -= event.clientY - previous.y;
    }
  }

  function endPointer(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    const points = [...pointers.current.values()];
    pinch.current = points.length === 2 ? { distance: distance(points), zoom: zoomRef.current } : null;
  }

  function openImage(image: { url: string; alt: string }) {
    pointers.current.clear();
    pinch.current = null;
    pendingScroll.current = null;
    zoomRef.current = 1;
    setZoom(1);
    setActive(image);
  }

  function closeImage() {
    dialogRef.current?.close();
    setActive(null);
  }

  return (
    <>
      {sections.map((section) => (
        <section className="gallery-public-section" key={section.id}>
          <h2>{section.title}</h2>
          {section.images.length ? <div className="product-grid editorial-gallery">
            {section.images.map((image) => (
              <figure key={image.publicId}>
                <button type="button" className="editorial-gallery-zoom" onClick={() => openImage(image)} aria-label={`Ampliar ${image.alt}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image.url} alt={image.alt} loading="lazy" />
                </button>
                <figcaption>{image.alt}</figcaption>
              </figure>
            ))}
          </div> : <p>Pronto compartiremos fotos acá.</p>}
        </section>
      ))}
      {active && <dialog ref={dialogRef} className="image-lightbox editorial-lightbox" aria-label="Foto ampliada" onClose={() => setActive(null)}
        onCancel={(event) => { event.preventDefault(); closeImage(); }}
        onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); closeImage(); } }}
        onClick={(event) => { if (event.target === event.currentTarget) closeImage(); }}>
        <button className="cart-close lightbox-close" onClick={closeImage} aria-label="Cerrar foto ampliada">✕</button>
        <div ref={stageRef} className="editorial-lightbox-stage" tabIndex={0} aria-label="Foto ampliada. Usá los botones para acercar o alejar y desplazate para ver los detalles."
          onPointerDown={startPointer} onPointerMove={movePointer} onPointerUp={endPointer} onPointerCancel={endPointer} onLostPointerCapture={endPointer}>
          <div className="editorial-lightbox-image" style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={active.url} alt={active.alt} draggable={false} />
          </div>
        </div>
        <div className="editorial-lightbox-controls" aria-label="Controles de zoom">
          <button type="button" onClick={() => changeZoom(zoomRef.current - .5)} aria-disabled={zoom <= 1} aria-label="Alejar foto">−</button>
          <span aria-live="polite">{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => changeZoom(zoomRef.current + .5)} aria-disabled={zoom >= 4} aria-label="Acercar foto">+</button>
        </div>
      </dialog>}
    </>
  );
}
