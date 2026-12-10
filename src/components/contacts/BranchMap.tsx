"use client";
import { useEffect, useRef, useState } from "react";

type B = { slug: string; name: string; lat: number; lng: number };

/** Yandex map (as on the original) with a tab per branch; the iframe only loads when scrolled near. */
export function BranchMap({ branches, initial, label, heading }: { branches: B[]; initial: string; label: string; heading?: React.ReactNode }) {
  const [slug, setSlug] = useState(initial);
  const [load, setLoad] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const b = branches.find((x) => x.slug === slug) ?? branches[0];

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setLoad(true), io.disconnect()), { rootMargin: "400px" });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref}>
      {/* heading and branch tabs share one row, so the map starts right below both */}
      <div className="mb-[var(--block-gap)] flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
      {heading}
      <div className="flex gap-1" role="tablist" aria-label={label}>
        {branches.map((x) => (
          <button key={x.slug} role="tab" aria-selected={x.slug === slug} onClick={() => setSlug(x.slug)}
            className={`kicker h-11 px-4 transition-colors ${x.slug === slug ? "bg-navy text-cream" : "ring-1 ring-inset ring-line"}`}>
            {x.name}
          </button>
        ))}
      </div>
      </div>
      <div className="relative aspect-[4/5] overflow-hidden bg-sand sm:aspect-[16/10] lg:aspect-auto lg:h-[min(56vh,520px)]" style={{ borderRadius: "24px 24px 0 0" }}>
        {load && b && (
          <iframe
            key={b.slug}
            title={`${label}: ${b.name}`}
            src={`https://yandex.uz/map-widget/v1/?ll=${b.lng},${b.lat}&z=16&pt=${b.lng},${b.lat},pm2rdm`}
            className="absolute inset-0 h-full w-full grayscale-[35%] sepia-[15%]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        )}
      </div>
    </div>
  );
}
