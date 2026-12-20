"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { site } from "@/content/site";

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [chapter, setChapter] = useState<string | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    // Wayfinding: name the chapter whose section crosses the middle of the screen.
    const chapters = Array.from(document.querySelectorAll<HTMLElement>("[data-chapter]"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setChapter((e.target as HTMLElement).dataset.chapter ?? null);
          else setChapter((c) => (c === (e.target as HTMLElement).dataset.chapter ? null : c));
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    chapters.forEach((c) => io.observe(c));
    return () => {
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, [pathname]);

  return (
    <>
      <a
        href="#main"
        className="label sr-only z-50 bg-bg px-4 py-3 text-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-500 ${
          scrolled ? "bg-bg/75 backdrop-blur-md" : "bg-transparent"
        }`}
      >
        <nav aria-label="Main" className="col-wide flex h-16 items-center justify-between">
          <Link href="/" className="label whitespace-nowrap text-ink transition-colors hover:text-signal-hot">
            William Blake
          </Link>
          <ul className="label flex items-center gap-4 text-ink-2 sm:gap-6 lg:gap-8">
            {site.nav.map((item) => (
              <li key={item.href} className={item.label === "Work" || item.label === "Contact" ? undefined : "max-md:hidden"}>
                <Link href={item.href} className="transition-colors hover:text-ink">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <a href={site.cv} className="text-signal transition-colors hover:text-signal-hot" download>
                CV
              </a>
            </li>
          </ul>
        </nav>
      </header>

      <p
        aria-hidden="true"
        className={`readout pointer-events-none fixed bottom-5 left-[var(--gut)] z-40 text-ink-2 transition-opacity duration-500 max-[899px]:hidden ${
          chapter ? "opacity-100" : "opacity-0"
        }`}
      >
        <span className="text-signal">{chapter?.slice(0, 2)}</span>
        <span className="ml-3">{chapter?.slice(3)}</span>
      </p>
    </>
  );
}
