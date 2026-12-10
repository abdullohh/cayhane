import Link from "next/link";
import { getDict } from "@/lib/prefs";

export default async function NotFound() {
  const t = await getDict();
  return (
    <div className="grid min-h-[80svh] place-items-center pt-topbar text-center">
      <div className="container-page py-16">
        <p className="display text-[34vw] leading-[0.8] text-navy/15 lg:text-[240px]" aria-hidden>404</p>
        <h1 className="display mt-8 text-[clamp(32px,8vw,56px)] leading-[1.02]">{t.notFound.title}</h1>
        <p className="mx-auto mt-4 max-w-md text-muted">{t.notFound.text}</p>
        <Link href="/menu" className="btn btn-primary mt-10">{t.home.toMenu} <span className="arrow" aria-hidden>→</span></Link>
      </div>
    </div>
  );
}
