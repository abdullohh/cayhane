import type { Metadata } from "next";
import { getDict } from "@/lib/prefs";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDict();
  return { title: t.footer.privacy, robots: { index: false } };
}

// Text is a plain-language placeholder (the original site links to a policy it never published) — have a lawyer review before launch.
export default async function PrivacyPage() {
  const t = await getDict();
  return (
    <div className="pt-topbar">
      <article className="container-page pb-24 pt-8 lg:pt-16">
        <div className="max-w-2xl">
          <h1 className="display text-[clamp(36px,9vw,72px)] leading-[1.02]">{t.footer.privacy}</h1>
          <div className="mt-10 space-y-5 leading-relaxed text-navy/85">
            {t.privacy.map((p) => <p key={p}>{p}</p>)}
          </div>
        </div>
      </article>
    </div>
  );
}
