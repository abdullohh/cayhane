"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setBranch, setLocale } from "@/app/actions";

/** Language / branch switches: persist in a cookie on the server, then re-render with the new values. */
export function usePrefs() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return {
    pending,
    setLocale: (l: string) => start(async () => { await setLocale(l); router.refresh(); }),
    setBranch: (s: string) => start(async () => { await setBranch(s); router.refresh(); }),
  };
}
