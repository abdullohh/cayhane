import Image from "next/image";

/**
 * Product photo in the arch. All sources are studio shots with the subject centred on a plain
 * backdrop (square or near-square), so `cover` + centre only trims backdrop at the sides — no
 * subject cropping, no distortion. Never scaled up by CSS; `sizes` keeps requests at display size.
 * The full-screen zoom view uses `contain` instead (see DishSheet).
 */
export function DishImage({ src, alt, name, sizes, priority, className = "", arch = "arch" }: { src: string | null; alt: string; name?: string; sizes: string; priority?: boolean; className?: string; arch?: "arch" | "arch-sm" | "none" }) {
  return (
    <div className={`relative overflow-hidden bg-sand ${arch === "none" ? "" : arch} ${className}`}>
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="dish-img" />
      ) : (
        // No photo yet: initial on sand, so the card keeps its shape and still reads as a dish
        <span className="display absolute inset-0 grid place-items-center text-[32px] text-navy/25" aria-hidden>
          {(name || alt).slice(0, 1)}
        </span>
      )}
    </div>
  );
}
