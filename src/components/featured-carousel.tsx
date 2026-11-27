"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function FeaturedCarousel({ children }: { children: ReactNode }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ overflow: false, start: true, end: true });

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    function updatePosition() {
      if (!track) return;
      const maxScroll = track.scrollWidth - track.clientWidth;
      setPosition({
        overflow: maxScroll > 1,
        start: track.scrollLeft <= 1,
        end: track.scrollLeft >= maxScroll - 1,
      });
    }

    const observer = new ResizeObserver(updatePosition);
    observer.observe(track);
    track.addEventListener("scroll", updatePosition, { passive: true });
    updatePosition();
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", updatePosition);
    };
  }, []);

  function move(direction: number) {
    const track = trackRef.current;
    const card = track?.firstElementChild;
    if (!track || !card) return;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({ left: direction * (card.getBoundingClientRect().width + gap), behavior: "smooth" });
  }

  return (
    <div className="featured-carousel" role="region" aria-label="Prendas destacadas de la semana">
      <div className="featured-carousel-track" ref={trackRef} tabIndex={0} aria-label="Deslizá para ver más prendas">
        {children}
      </div>
      {position.overflow && (
        <div className="featured-carousel-controls">
          <button type="button" onClick={() => move(-1)} disabled={position.start} aria-label="Prendas anteriores">←</button>
          <button type="button" onClick={() => move(1)} disabled={position.end} aria-label="Prendas siguientes">→</button>
        </div>
      )}
    </div>
  );
}
