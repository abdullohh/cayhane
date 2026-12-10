"use client";
import { useEffect, useRef, useState } from "react";

/** Horizontal rail. Touch scrolls natively; on mouse/trackpad screens arrow buttons page it by ~80%. */
export function Rail({ children, prevLabel, nextLabel }: { children: React.ReactNode; prevLabel: string; nextLabel: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setEdge({ start: el.scrollLeft < 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { el.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);

  const page = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const btn = "grid size-12 place-items-center bg-cream text-navy ring-1 ring-navy/30 transition-[opacity,transform] active:scale-90 disabled:pointer-events-none disabled:opacity-0";

  return (
    <div className="relative">
      <ul ref={ref} className="no-scrollbar px-edge scroll-px-edge flex snap-x snap-mandatory gap-[var(--grid-gap)] overflow-x-auto pb-2">
        {children}
      </ul>
      <div className="container-page pointer-events-none absolute inset-x-0 top-[calc(50%-3rem)] hidden justify-between [@media(hover:hover)_and_(pointer:fine)]:flex">
        <button type="button" onClick={() => page(-1)} disabled={edge.start} aria-label={prevLabel} className={`${btn} pointer-events-auto -translate-x-1/2`}>←</button>
        <button type="button" onClick={() => page(1)} disabled={edge.end} aria-label={nextLabel} className={`${btn} pointer-events-auto translate-x-1/2`}>→</button>
      </div>
    </div>
  );
}
