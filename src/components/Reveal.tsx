"use client";
import { Fragment, useEffect, useRef, type ElementType, type ComponentPropsWithoutRef } from "react";

type Props<T extends ElementType> = { as?: T; variant?: "rise" | "fade" | "arch"; delay?: number; className?: string; children?: React.ReactNode } & Omit<ComponentPropsWithoutRef<T>, "as">;

/** Adds `.is-in` once the element enters the viewport; the animation itself lives in globals.css. */
export function Reveal<T extends ElementType = "div">({ as, variant = "rise", delay = 0, className = "", children, style, ...rest }: Props<T>) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => observe(ref.current), []);
  const Tag = (as ?? "div") as ElementType;
  return (
    <Tag ref={ref} data-reveal={variant} className={className} style={{ ...style, "--delay": `${delay}ms` }} {...rest}>
      {children}
    </Tag>
  );
}

/** Headline that rises word by word from a mask. */
export function Words({ text, as: Tag = "span", className = "", delay = 0 }: { text: string; as?: ElementType; className?: string; delay?: number }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => observe(ref.current), []);
  return (
    <Tag ref={ref} className={`words ${className}`} style={{ "--delay": `${delay}ms` }} aria-label={text}>
      {text.split(" ").map((w, i) => (
        // the space sits between the inline-blocks: inside one it would collapse and glue words together
        <Fragment key={i}>
          {i > 0 && " "}
          <span aria-hidden><span style={{ "--i": i } as React.CSSProperties}>{w}</span></span>
        </Fragment>
      ))}
    </Tag>
  );
}

// One shared IntersectionObserver. A scroll+rAF loop is throttled hard during iOS momentum
// scrolling, which left reveals stuck half-shown ("frozen") until the fling settled; the observer
// is driven by the compositor and keeps firing throughout. rootMargin lifts the trigger line to
// ~90% of the viewport; an element a fast jump (anchor link, fling) skipped past is already above
// the viewport, so its first callback reports top < 0 and we reveal it at once.
let io: IntersectionObserver | null = null;
function ensure() {
  if (io || typeof IntersectionObserver === "undefined") return io;
  io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting || e.boundingClientRect.top < 0) {
          e.target.classList.add("is-in");
          io!.unobserve(e.target);
        }
      }
    },
    { rootMargin: "0px 0px -10% 0px" },
  );
  return io;
}
function observe(el: HTMLElement | null) {
  if (!el) return;
  const obs = ensure();
  if (!obs) { el.classList.add("is-in"); return; } // no observer support: just show it
  obs.observe(el);
  return () => obs.unobserve(el);
}
