"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [chapter, setChapter] = useState<string | null>(null);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    // The menu is phone-only, so don't leave it open behind the desktop layout.
    const wide = window.matchMedia("(min-width: 48rem)");
    document.documentElement.style.overflowY = "hidden";
    const close = () => setOpen(false);
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", close);
    // Back and Forward change the page without a click in the menu.
    window.addEventListener("popstate", close);
    return () => {
      document.documentElement.style.overflowY = "";
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", close);
      window.removeEventListener("popstate", close);
    };
  }, [open]);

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

  // The chosen link is about to be hidden, so hand focus back to the button.
  const choose = () => {
    menuButton.current?.focus({ preventScroll: true });
    setOpen(false);
  };
  const current = (href: string) => (href === "/writing" && pathname.startsWith("/writing") ? "page" : undefined);

  return (
    <>
      <a
        href="#main"
        className="label sr-only z-50 bg-bg px-4 py-3 text-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
          open ? "bg-bg" : scrolled ? "bg-bg/90 backdrop-blur-md" : "bg-transparent"
        }`}
      >
        <nav
          aria-label="Main"
          className="mx-[var(--gut)] min-[900px]:mx-[var(--cx0)]"
          onBlur={(e) => {
            // Tabbing out of the open menu closes it, so focus never lands on something hidden behind it.
            if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
          }}
        >
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-6">
              <Link
                href="/"
                onClick={() => setOpen(false)}
                className="label inline-flex h-11 items-center whitespace-nowrap text-ink transition-colors hover:text-signal-hot"
              >
                William Blake
              </Link>
              <p
                aria-hidden="true"
                className={`readout pointer-events-none whitespace-nowrap text-ink-2 transition-opacity duration-500 max-[1099px]:hidden ${
                  chapter ? "opacity-100" : "opacity-0"
                }`}
              >
                <span className="text-signal">{chapter?.slice(0, 2)}</span>
                <span className="ml-3">{chapter?.slice(3)}</span>
              </p>
            </div>
            <ul className="label flex items-center gap-6 text-ink-2 max-md:hidden lg:gap-8">
              {site.nav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={current(item.href)}
                    className="inline-flex h-11 items-center transition-colors hover:text-ink aria-[current=page]:text-ink"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href={site.cv} className="inline-flex h-11 items-center text-signal transition-colors hover:text-signal-hot" download>
                  CV
                </a>
              </li>
            </ul>
            <button
              ref={menuButton}
              type="button"
              aria-expanded={open}
              aria-controls="phone-menu"
              onClick={() => setOpen((o) => !o)}
              className="label -mr-3 h-11 px-3 text-ink md:hidden"
            >
              {open ? "Close" : "Menu"}
            </button>
          </div>
          <ul id="phone-menu" hidden={!open} className="h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-rule pt-2 pb-6 md:hidden">
            {site.nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={current(item.href)}
                  onClick={choose}
                  className="display flex min-h-14 items-center text-[1.75rem] text-ink hover:text-signal-hot"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <a
                href={site.cv}
                onClick={choose}
                className="display flex min-h-14 items-center text-[1.75rem] text-signal hover:text-signal-hot"
                download
              >
                CV
              </a>
            </li>
          </ul>
        </nav>
      </header>
    </>
  );
}
