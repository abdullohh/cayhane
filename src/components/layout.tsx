// Layout primitives. All spacing and widths come from the tokens in globals.css
// (--container-max, --gutter, --grid-cols, --grid-gap, --section-y, --block-gap).
import type { ElementType } from "react";
import { fitCols, fitVw, longest } from "@/lib/format";

type Base = { as?: ElementType; className?: string; children?: React.ReactNode; id?: string };

/** Centered content container: 1360px max, responsive side padding. */
export function Container({ as: Tag = "div", className = "", children, id }: Base) {
  return <Tag id={id} className={`container-page ${className}`}>{children}</Tag>;
}

/** Shared column grid: 4 cols (phone) · 8 (tablet) · 12 (desktop). */
export function Grid({ as: Tag = "div", className = "", children, id }: Base) {
  return <Tag id={id} className={`grid-layout ${className}`}>{children}</Tag>;
}

const TONES = {
  cream: "text-navy",
  plain: "",
  sand: "bg-sand text-navy",
  espresso: "bg-espresso text-cream",
  burgundy: "bg-burgundy text-cream",
} as const;

/** A page section: tone, vertical rhythm, and (unless `bleed`) the content container. */
export function Section({ tone = "cream", bleed, className = "", children, id, labelledBy }: Base & { tone?: keyof typeof TONES; bleed?: boolean; labelledBy?: string }) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={`section-y relative ${TONES[tone]} ${className}`}>
      {bleed ? children : <Container>{children}</Container>}
    </section>
  );
}

// Heading sizes: phones/tablets use `base`, desktop `lg`. Both are capped so the longest word
// fits — on phones the container, on desktop the number of grid columns the heading occupies.
const TITLE = {
  // one desktop scale: page H1 72–104 · section H2 48–64 · small section H2 40–48
  xl: { base: "24vw", lg: "clamp(72px, 5.6vw, 104px)", leading: "leading-[0.95]" },
  lg: { base: "clamp(32px, 10vw, 56px)", lg: "clamp(48px, 3.6vw, 64px)", leading: "leading-[1.02]" },
  md: { base: "clamp(28px, 8vw, 44px)", lg: "clamp(40px, 2.8vw, 48px)", leading: "leading-[1.02]" },
} as const;
type TitleSize = keyof typeof TITLE;
const titleClass = (size: TitleSize) => `display text-[length:var(--t)] [text-wrap:balance] lg:text-[length:var(--t-lg)] ${TITLE[size].leading}`;
const titleStyle = (size: TitleSize, fitText: string | undefined, cols: number) => {
  const word = fitText ? longest(fitText) : "";
  return {
    "--t": word ? `min(${TITLE[size].base}, ${fitVw(word, 100)})` : TITLE[size].base,
    "--t-lg": word ? `min(${TITLE[size].lg}, ${fitCols(word, cols, 999)})` : TITLE[size].lg,
  };
};

/**
 * Kicker + display title (+ optional right-aligned aside) with the shared heading → content gap.
 * On phones the title shrinks if its longest word wouldn't fit (pass `fitText` when `title` is a node).
 */
export function SectionHeading({ id, kicker, title, fitText, cols = 12, aside, size = "lg", as: Tag = "h2", className = "", kickerClass = "text-muted" }: {
  id?: string; kicker?: React.ReactNode; title: React.ReactNode; fitText?: string; cols?: number; aside?: React.ReactNode; size?: TitleSize; as?: ElementType; className?: string; kickerClass?: string;
}) {
  return (
    <header className={`mb-[var(--block-gap)] flex flex-wrap items-end justify-between gap-x-8 gap-y-4 ${className}`}>
      <div className="min-w-0">
        {kicker && <p className={`kicker mb-6 ${kickerClass}`}>{kicker}</p>}
        <Tag id={id} className={titleClass(size)} style={titleStyle(size, fitText ?? (typeof title === "string" ? title : undefined), cols)}>{title}</Tag>
      </div>
      {aside && <div className="flex-none pb-1">{aside}</div>}
    </header>
  );
}

/** Page top: clears the top bar, then the page heading with the same rhythm everywhere. */
export function PageHeader({ kicker, title, fitText, note }: { kicker?: React.ReactNode; title: React.ReactNode; fitText: string; note?: React.ReactNode }) {
  return (
    <Container className="pb-8 pt-8 lg:pb-12 lg:pt-16">
      {kicker && <p className="kicker mb-6 text-muted">{kicker}</p>}
      <h1 className={titleClass("xl")} style={titleStyle("xl", fitText, 12)}>{title}</h1>
      {note && <p className="mt-4 text-sm text-muted">{note}</p>}
    </Container>
  );
}
