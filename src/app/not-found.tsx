import type { Metadata } from "next";
import SiteLayout from "./(site)/layout";
import NotFound from "./(site)/not-found";
import { getDict } from "@/lib/prefs";

// Unmatched URLs never reach the (site) group's not-found, so the root one renders it inside the site chrome.
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDict()).notFound.title };
}

export default function RootNotFound() {
  return (
    <SiteLayout>
      <NotFound />
    </SiteLayout>
  );
}
