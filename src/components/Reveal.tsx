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

// One shared rAF scroll check instead of IntersectionObserver: IO never fires for elements a fast
// jump (anchor link, fling) skips over, which would leave content above the viewport hidden.
const pending = new Set<HTMLElement>();
let ticking = false;
function check() {
  ticking = false;
  const limit = window.innerHeight * 0.9;
  for (const el of pending) {
    if (el.getBoundingClientRect().top < limit) {
      el.classList.add("is-in");
      pending.delete(el);
    }
  }
  if (!pending.size) window.removeEventListener("scroll", onScroll);
}
function onScroll() {
  if (!ticking) { ticking = true; requestAnimationFrame(check); }
}
function observe(el: HTMLElement | null) {
  if (!el) return;
  if (!pending.size) window.addEventListener("scroll", onScroll, { passive: true });
  pending.add(el);
  onScroll();
  return () => { pending.delete(el); };
}
