"use client";
import Image from "next/image";
import { AnimatePresence, motion, useDragControls, useReducedMotion } from "motion/react";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { dictionaries, type Locale } from "@/lib/i18n";
import { formatPrice } from "@/lib/format";
import type { Dish } from "@/lib/menu";
import { DishImage } from "./DishImage";

const SPRING = { type: "spring", stiffness: 380, damping: 38 } as const;
const EASE = [0.16, 1, 0.3, 1] as const;

/** Product detail. Phones: draggable bottom sheet, swipe the photo for the next dish. Desktop: dialog. */
export function DishSheet({ dishes, index, onIndex, onClose, locale, telegram }: { dishes: Dish[]; index: number | null; onIndex: (i: number) => void; onClose: () => void; locale: Locale; telegram: string }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>{index !== null && dishes[index] && <Sheet key="sheet" dishes={dishes} index={index} onIndex={onIndex} onClose={onClose} locale={locale} telegram={telegram} />}</AnimatePresence>,
    document.body,
  );
}

function Sheet({ dishes, index, onIndex, onClose, locale, telegram }: { dishes: Dish[]; index: number; onIndex: (i: number) => void; onClose: () => void; locale: Locale; telegram: string }) {
  const t = dictionaries[locale];
  const dish = dishes[index];
  const reduce = useReducedMotion();
  const [dir, setDir] = useState(0);
  const [zoom, setZoom] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [desktop, setDesktop] = useState(false);
  const drag = useDragControls();
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  useFocusTrap(rootRef);

  const go = (d: number) => {
    const next = index + d;
    if (next < 0 || next >= dishes.length) return;
    setDir(d);
    onIndex(next);
  };

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    setDesktop(mq.matches);
    const prevFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; prevFocus?.focus?.({ preventScroll: true }); };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") (zoom ? setZoom(false) : onClose());
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const prev = dishes[index - 1], next = dishes[index + 1];

  return (
    <div ref={rootRef} className="fixed inset-0 z-[70] flex items-end justify-center lg:items-center" role="dialog" aria-modal="true" aria-labelledby="dish-title">
      <motion.div className="absolute inset-0 bg-espresso/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div
        className="relative flex max-h-[94svh] w-full flex-col overflow-y-auto overscroll-contain bg-cream text-navy lg:grid lg:max-h-[86vh] lg:w-[min(1080px,92vw)] lg:grid-cols-[1.05fr_1fr] lg:overflow-hidden"
        initial={desktop ? { opacity: 0, y: 40, scale: 0.98 } : { y: "100%" }}
        animate={desktop ? { opacity: 1, y: 0, scale: 1 } : { y: 0 }}
        exit={desktop ? { opacity: 0, y: 30, scale: 0.98 } : { y: "100%" }}
        transition={reduce ? { duration: 0 } : SPRING}
        drag={desktop ? false : "y"}
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.7 }}
        onDragEnd={(_, i) => (i.offset.y > 120 || i.velocity.y > 500) && onClose()}
      >
        {/* drag handle strip: pulling it down closes the sheet; the rest of the sheet scrolls */}
        <div className="absolute inset-x-0 top-0 z-10 flex h-8 touch-none justify-center pt-2.5 lg:hidden" onPointerDown={(e) => drag.start(e)} aria-hidden><span className="h-1 w-10 rounded-full bg-navy/20" /></div>
        <button ref={closeRef} type="button" onClick={onClose} aria-label={t.nav.close} className="absolute right-3 top-3 z-20 grid size-11 place-items-center bg-cream text-navy ring-1 ring-line transition-transform active:scale-90 lg:right-5 lg:top-5">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="1.5" /></svg>
        </button>

        {/* Photo: swipe sideways for the neighbouring dish, tap to enlarge */}
        <div className="relative px-5 pt-7 lg:p-8">
          <div className="relative mx-auto h-[min(36svh,360px)] w-full max-w-[400px] lg:h-full lg:min-h-[520px] lg:max-w-none">
            <AnimatePresence initial={false} custom={dir} mode="popLayout">
              <motion.button
                key={dish.id}
                type="button"
                custom={dir}
                aria-label={t.menu.zoom}
                onClick={() => { if (swiped.current) { swiped.current = false; return; } if (dish.image) setZoom(true); }}
                // sideways swipe = neighbouring dish (plain pointer handling; vertical moves scroll the sheet)
                onPointerDown={(e) => { swipe.current = { x: e.clientX, y: e.clientY }; }}
                onPointerUp={(e) => {
                  const st = swipe.current; swipe.current = null;
                  if (!st) return;
                  const dx = e.clientX - st.x, dy = e.clientY - st.y;
                  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) { swiped.current = true; go(dx < 0 ? 1 : -1); }
                }}
                className="absolute inset-0 block cursor-zoom-in touch-pan-y"
                variants={{ enter: (d: number) => ({ x: d * 80, opacity: 0 }), center: { x: 0, opacity: 1 }, exit: (d: number) => ({ x: d * -80, opacity: 0 }) }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: reduce ? 0 : 0.45, ease: EASE }}
              >
                <DishImage src={dish.image} alt={dish.name} sizes="(min-width:1024px) 540px, 92vw" className="h-full w-full" priority />
              </motion.button>
            </AnimatePresence>
          </div>
        </div>

        <div className="flex min-h-0 flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-5 lg:overflow-y-auto lg:px-10 lg:py-14">
          <p className="kicker text-burgundy">{dish.category}</p>
          <h2 id="dish-title" className="display mt-3 text-[clamp(26px,7.5vw,34px)] leading-[1.05] [text-wrap:balance] lg:text-[clamp(32px,2.4vw,42px)]">{dish.name}</h2>
          <div className="mt-6 flex items-end justify-between gap-4 border-t border-line pt-5">
            <p className="display price text-[clamp(36px,10vw,52px)] text-burgundy">
              {formatPrice(dish.price)}<small className="font-sans text-base normal-case">{t.currency}</small>
            </p>
            {!dish.available && <span className="kicker bg-navy px-2.5 py-1.5 text-cream">{t.menu.unavailable}</span>}
          </div>
          <a href={telegram} target="_blank" rel="noopener noreferrer" className="btn btn-ghost mt-6 w-full text-navy lg:w-auto lg:self-start">
            {t.menu.orderTelegram} <span className="arrow" aria-hidden>→</span>
          </a>
          <div className="mt-auto grid grid-cols-2 gap-3 pt-6 text-left">
            <NavBtn label={t.menu.prev} disabled={!prev} onClick={() => go(-1)} dir="←" />
            <NavBtn label={t.menu.next} disabled={!next} onClick={() => go(1)} dir="→" right />
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {zoom && dish.image && (
          <motion.div className="fixed inset-0 z-[80] bg-espresso" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setZoom(false)}>
            <motion.div className="absolute inset-0" style={{ touchAction: "pinch-zoom" }} initial={{ scale: 0.92 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} transition={{ duration: 0.4, ease: EASE }}>
              <Image src={dish.image} alt={dish.name} fill sizes="100vw" className="object-contain" />
            </motion.div>
            <button type="button" aria-label={t.nav.close} className="absolute right-4 top-[calc(env(safe-area-inset-top)+12px)] grid size-11 place-items-center bg-cream text-navy">
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="1.5" /></svg>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NavBtn({ label, disabled, onClick, dir, right }: { label: string; disabled: boolean; onClick: () => void; dir: string; right?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className="kicker flex h-12 items-center justify-center gap-2 text-navy ring-1 ring-inset ring-navy/30 transition-[background-color,color,transform] hover:bg-navy hover:text-cream active:scale-[0.97] disabled:pointer-events-none disabled:opacity-30">
      {right ? <>{label} <span aria-hidden>{dir}</span></> : <><span aria-hidden>{dir}</span> {label}</>}
    </button>
  );
}
