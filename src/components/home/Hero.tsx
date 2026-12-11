"use client";
import Image from "next/image";
import { motion, useMotionTemplate, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { OpenDot } from "@/components/site/Header";

type Props = { title: string; kicker: string; line: string; tagline: string; scroll: string; branch: { name: string; address: string; hours: string; open: boolean; openLabel: string } };

/**
 * The brand's own tea video sits in an arch (the chayhana iwan) behind/over a giant wordmark.
 * Scrolling opens the arch to full-bleed, then the tagline takes over (refs 1 + 4).
 */
export function Hero({ title, kicker, line, tagline, scroll, branch }: Props) {
  const ref = useRef<HTMLElement>(null);
  // reduced motion is applied after mount: server and first client render must match (hydration)
  const prefersReduced = useReducedMotion();
  const [reduce, setReduce] = useState(false);
  useEffect(() => setReduce(!!prefersReduced), [prefersReduced]);
  const [desktop, setDesktop] = useState(false);
  const [playVideo, setPlayVideo] = useState(false);

  useEffect(() => {
    const mq = matchMedia("(min-width: 1024px)");
    const set = () => setDesktop(mq.matches);
    set();
    mq.addEventListener("change", set);
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    setPlayVideo(!reduce && !saveData);
    return () => mq.removeEventListener("change", set);
  }, [reduce]);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  // Mobile browsers deliver scroll events coalesced in bursts during a momentum fling, so the raw
  // progress value steps in large jumps and the scrubbed arch/wordmark appear to snap each gesture.
  // A spring interpolates between those steps, turning the scrub buttery-smooth; it settles fast
  // enough (restDelta) that the arch still feels tied to the finger rather than lagging behind.
  const p = useSpring(scrollYProgress, { stiffness: 190, damping: 38, restDelta: 0.0004 });
  // Arch geometry: [top, side, bottom] insets in % at rest
  const [t0, s0, b0] = desktop ? [16, 37, 0] : [27, 8, 17];
  // At rest only the name is on screen. Scrolling: the arch rises from below (0 → 0.3),
  // then opens to full-bleed (0.3 → 0.65), then the tagline lands.
  const top = useTransform(p, [0, 0.3, 0.65], [100, t0, 0]);
  const side = useTransform(p, [0.3, 0.65], [s0, 0]);
  const bottom = useTransform(p, [0.3, 0.65], [b0, 0]);
  const radius = useTransform(p, [0, 0.6, 0.65], [999, 400, 0]);
  const clipPath = useMotionTemplate`inset(${top}% ${side}% ${bottom}% ${side}% round ${radius}px ${radius}px 0 0)`;
  const videoScale = useTransform(p, [0.3, 0.65], [1.06, 1]); // source is 1080px portrait — keep upscaling minimal
  const wordY = useTransform(p, [0, 0.65], ["0%", "-35%"]);
  const introOpacity = useTransform(p, [0, 0.15], [1, 0]);
  const tagOpacity = useTransform(p, [0.62, 0.78], [0, 1]);
  const tagY = useTransform(p, [0.62, 0.82], [40, 0]);

  return (
    <section ref={ref} className={`relative bg-espresso text-cream ${reduce ? "h-[var(--vh100)]" : "h-[calc(var(--vh100)*2.4)]"}`} aria-label={title}>
      <div className="sticky top-0 h-[var(--vh100)] overflow-hidden">
        {/* The name — fully visible at rest; the arch rises over it on scroll */}
        <motion.p
          aria-hidden
          style={reduce ? undefined : { y: wordY }}
          className={`display pointer-events-none absolute inset-x-0 select-none text-center text-[19.5vw] leading-none tracking-[-0.02em] text-cream top-1/2 -translate-y-1/2 lg:text-[19vw] ${reduce ? "z-10" : ""}`}
        >
          {title}
        </motion.p>

        <motion.div className="absolute inset-0 overflow-hidden" style={reduce ? undefined : { clipPath, willChange: "clip-path" }}>
          {/* Scaling a playing video each frame re-rasterises it; on phones that compounds with the
              clip-path scrub and stutters, so only the desktop keeps the subtle zoom. */}
          <motion.div className="absolute inset-0" style={reduce || !desktop ? undefined : { scale: videoScale }}>
            <Image src="/brand/hero-poster.jpg" alt="" fill priority sizes="100vw" className="object-cover" />
            {playVideo && (
              <video className="absolute inset-0 h-full w-full object-cover" autoPlay muted loop playsInline preload="auto" poster="/brand/hero-poster.jpg" aria-hidden>
                <source src="/video/hero-desktop.mp4" type="video/mp4" media="(min-width: 768px)" />
                <source src="/video/hero-mobile.mp4" type="video/mp4" />
              </video>
            )}
          </motion.div>
          <div className={`absolute inset-0 ${reduce ? "bg-espresso/70" : "bg-gradient-to-b from-espresso/30 via-transparent to-espresso/70"}`} />
        </motion.div>

        {/* Intro copy around the arch */}
        <motion.div style={reduce ? undefined : { opacity: introOpacity }} className="container-page absolute inset-x-0 bottom-0 pb-[calc(var(--dock-h)+var(--space-4))] lg:pb-10">
          <h1 className="sr-only">{title} — {line}</h1>
          <div className="flex items-end justify-between gap-6">
            <div className="max-w-[16rem] lg:max-w-xs">
              <p className="kicker text-cream/60">{kicker}</p>
              <p className="mt-2 text-[15px] leading-snug lg:text-lg">{line}</p>
            </div>
            <div className="hidden text-right text-sm lg:block">
              <p className="kicker flex items-center justify-end gap-2 text-cream/60"><OpenDot open={branch.open} /> {branch.openLabel}</p>
              <p className="mt-2">{branch.address}</p>
              <p className="text-cream/70">{branch.hours}</p>
            </div>
            <p className="kicker flex flex-col items-center gap-2 text-cream/60 lg:hidden">
              <span className="block h-8 w-px origin-top animate-pulse bg-cream/60" aria-hidden />
              {scroll}
            </p>
          </div>
        </motion.div>

        {/* Tagline: on the container's left edge, two lines ("Место, где хочется / остаться") */}
        <motion.div style={reduce ? { opacity: 0 } : { opacity: tagOpacity, y: tagY }} aria-hidden={reduce} className="container-page absolute inset-x-0 bottom-[calc(var(--dock-h)+var(--space-12))] lg:bottom-16">
          <p className="display max-w-[19ch] text-[11vw] leading-[1.02] lg:text-[clamp(56px,4.6vw,88px)]">{tagline}</p>
        </motion.div>
      </div>
    </section>
  );
}
