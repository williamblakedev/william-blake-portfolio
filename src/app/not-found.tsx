import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/content/site";

export const metadata: Metadata = { title: `Page not found — ${site.name}` };

export default function NotFound() {
  return (
    <main id="main" className="col-wide min-h-[80svh] pt-[18vh] pb-[14vh]">
      <p className="label text-signal">404</p>
      <h1 className="display mt-6 max-w-[16ch] text-[clamp(2.4rem,1.6rem+3.4vw,5rem)] text-ink">The line stops here.</h1>
      <p className="prose-body mt-8 max-w-[40rem]">
        That page doesn&apos;t exist or has moved. Try the{" "}
        <Link href="/" className="link">
          home page
        </Link>{" "}
        or the{" "}
        <Link href="/writing" className="link">
          writing
        </Link>
        .
      </p>
    </main>
  );
}
