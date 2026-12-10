"use client";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, type TargetAndTransition, type Variants as MotionVariants } from "motion/react";
import { useRef, useState } from "react";
import { DishImage } from "@/components/menu/DishImage";
import { formatPrice } from "@/lib/format";
import type { Dish } from "@/lib/menu";

const DEPTH = 3; // cards visible in the stack
const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * "We recommend": a stacked deck (ref. 6). Replaces the original pop-up.
 * Both arrows throw the FRONT card toward the arrow: → shows the next dish, ← the previous one.
 * A swipe throws it the way the finger went and shows the next dish.
 * Cards on screen are instances (own key), so a dish can fly off on one side while it is dealt back
 * into the stack — the order always stays prev / current / next.
 */
type Inst = { key: number; idx: number };
type Move = { flyKey: number; side: 1 | -1; dir: 1 | -1 };

export function Deck({ dishes, currency, hint, prevLabel, nextLabel }: { dishes: Dish[]; currency: string; hint: string; prevLabel: string; nextLabel: string }) {
  const n = dishes.length;
  const size = Math.min(DEPTH, n);
  const [cards, setCards] = useState<Inst[]>(() => Array.from({ length: size }, (_, d) => ({ key: d, idx: d })));
  const cardsRef = useRef(cards);
  const nextKey = useRef(size);
  const [move, setMove] = useState<Move>({ flyKey: -1, side: 1, dir: 1 });
  const reduce = !!useReducedMotion();
  if (!n) return null;

  const go = (dir: 1 | -1, side: 1 | -1 = dir) => {
    if (n < 2) return;
    const cs = cardsRef.current, front = cs[0];
    const deal = (idx: number) => ({ key: nextKey.current++, idx: (idx + n) % n });
    const next = (dir === 1
      ? [...cs.slice(1), deal(cs[cs.length - 1].idx + 1)] // front flies off, a new card joins the back
      : [deal(front.idx - 1), deal(front.idx), ...cs.slice(1, -1)] // front flies off, previous comes up, back card sinks
    ).slice(0, size);
    cardsRef.current = next;
    setMove({ flyKey: front.key, side, dir });
    setCards(next);
  };

  return (
    <div>
      <div className="relative mx-auto h-[500px] w-full max-w-[340px] lg:h-[560px] lg:max-w-[380px]">
        <AnimatePresence initial={false} custom={move}>
          {cards
            .map((c, depth) => <Card key={c.key} instKey={c.key} dish={dishes[c.idx]} depth={depth} move={move} reduce={reduce} canSwipe={n > 1} onFlung={(side) => go(1, side)} currency={currency} />)
            .reverse()}
        </AnimatePresence>
      </div>
      {/* clearance for the back cards: 2 × 18px offset + tilt overhang */}
      <div className="mx-auto mt-20 flex max-w-[340px] items-center justify-between">
        <button type="button" onClick={() => go(-1)} disabled={n < 2} aria-label={prevLabel} className="grid size-12 place-items-center ring-1 ring-navy/30 transition-transform active:scale-90 disabled:opacity-30">←</button>
        <p className="kicker text-muted" aria-live="polite">{hint} · {cards[0].idx + 1}/{n}</p>
        <button type="button" onClick={() => go(1)} disabled={n < 2} aria-label={nextLabel} className="grid size-12 place-items-center ring-1 ring-navy/30 transition-transform active:scale-90 disabled:opacity-30">→</button>
      </div>
    </div>
  );
}

const stackPose = (depth: number): TargetAndTransition => ({ x: 0, scale: 1 - depth * 0.05, y: depth * 18, rotate: depth === 0 ? 0 : depth % 2 ? 2.5 : -2.5, opacity: 1 });

/**
 * One card. Swipe = plain pointer handler on an inner layer: horizontal moves follow the finger 1:1,
 * vertical moves scroll the page (touch-action: pan-y). Past 90px or a fast flick the card flies off,
 * then the deck advances; otherwise it springs back. (motion's drag kept ownership of x after release,
 * so the fly-off and exit animations fought each other — that was the jumping.)
 */
function Card({ instKey, dish: d, depth, move, reduce, canSwipe, onFlung, currency }: { instKey: number; dish: Dish; depth: number; move: Move; reduce: boolean; canSwipe: boolean; onFlung: (side: 1 | -1) => void; currency: string }) {
  const top = depth === 0;
  const t = (dur: number) => (reduce ? { duration: 0 } : { duration: dur, ease: EASE });
  const enteredAt = useRef(depth); // where this instance was dealt: the front (after ←) or the back
  const variants: MotionVariants = {
    enter: () => (enteredAt.current === 0 ? { x: 0, y: -12, scale: 0.94, rotate: 0, opacity: 0 } : { x: 0, y: 56, scale: 0.82, rotate: 0, opacity: 0 }),
    exit: (m: Move) => (m.flyKey === instKey ? { x: m.side * 440, rotate: m.side * 14, opacity: 0, transition: t(0.45) } : { y: 56, scale: 0.82, opacity: 0, transition: t(0.3) }),
  };
  const layer = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);
  const start = useRef<{ x: number; y: number; t: number; id: number; axis: "x" | "y" | null } | null>(null);

  // The finger offset is written straight to the inner layer; release uses a CSS transition.
  const place = (dx: number, opacity: number, transition: string) => {
    const el = layer.current;
    if (!el) return;
    el.style.transition = transition;
    el.style.transform = dx ? `translateX(${dx}px)` : "";
    el.style.opacity = String(opacity);
  };

  const onDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    start.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId, axis: null };
  };
  const onMove = (e: React.PointerEvent) => {
    const st = start.current;
    if (!st || st.id !== e.pointerId) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!st.axis && Math.hypot(dx, dy) > 6) {
      st.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y"; // vertical = page scroll, leave it alone
      if (st.axis === "x") (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    if (st.axis === "x") { dragged.current = true; place(dx, 1, "none"); }
  };
  const onUp = (e: React.PointerEvent) => {
    const st = start.current;
    start.current = null;
    if (!st || st.axis !== "x") return;
    const dx = e.clientX - st.x;
    const velocity = (dx / Math.max(e.timeStamp - st.t, 1)) * 1000;
    setTimeout(() => (dragged.current = false)); // swallow the click that follows a drag
    if (Math.abs(dx) > 90 || Math.abs(velocity) > 600) {
      const side = dx < 0 ? -1 : 1;
      const ms = reduce ? 0 : 280;
      place(side * 460, 0, `transform ${ms}ms cubic-bezier(.16,1,.3,1), opacity ${ms}ms ease-out`);
      setTimeout(() => onFlung(side), ms);
    } else {
      place(0, 1, reduce ? "none" : "transform 380ms cubic-bezier(.16,1,.3,1)");
    }
  };

  return (
    <motion.div
      custom={move}
      className="absolute inset-0 origin-bottom"
      style={{ zIndex: 10 - depth }}
      variants={variants}
      initial="enter"
      animate={stackPose(depth)}
      exit="exit"
      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 30 }}
      aria-hidden={!top}
    >
      {/* inner layer: only the finger offset lives here, so it never competes with the stack animation */}
      <div
        ref={layer}
        className="h-full touch-pan-y select-none"
        onPointerDown={top && canSwipe ? onDown : undefined}
        onPointerMove={top && canSwipe ? onMove : undefined}
        onPointerUp={top && canSwipe ? onUp : undefined}
        onPointerCancel={top && canSwipe ? onUp : undefined}
      >
        <Link
          href={`/menu?dish=${d.id}`}
          tabIndex={top ? 0 : -1}
          draggable={false}
          onClick={(e) => dragged.current && e.preventDefault()}
          className={`flex h-full flex-col bg-cream-2 p-4 shadow-[0_30px_60px_-30px_rgb(36_23_18/0.55)] ring-1 ring-line ${top ? "" : "[&>*]:opacity-0"}`}
        >
          <DishImage src={d.image} alt={d.name} sizes="380px" className="min-h-0 flex-1" />
          <div className="pt-4">
            <p className="kicker text-burgundy">{d.category}</p>
            <p className="display mt-2 text-[22px] leading-[1.08] [text-wrap:balance]">{d.name}</p>
            <p className="price mt-2 text-burgundy">{formatPrice(d.price)}<small>{currency}</small></p>
          </div>
        </Link>
      </div>
    </motion.div>
  );
}
