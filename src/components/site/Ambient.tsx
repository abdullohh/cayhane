"use client";
import { useEffect, useRef } from "react";

/** Fixed, slowly drifting arch lattice behind the page (styles: `.ambient` in globals.css). */
export function Ambient() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // pause the drift while the tab is hidden
    const sync = () => ref.current?.toggleAttribute("data-paused", document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  return <div ref={ref} className="ambient" aria-hidden />;
}
