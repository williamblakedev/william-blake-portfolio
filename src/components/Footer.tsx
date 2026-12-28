import Link from "next/link";
import { profiles, site } from "@/content/site";

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-rule">
      <div className="col-wide flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="readout text-ink-3">
          {site.name} · {site.location}
        </p>
        <ul className="readout flex flex-wrap gap-x-6 text-ink-2">
          <li>
            <Link href="/about" className="inline-flex min-h-11 items-center hover:text-ink">
              About
            </Link>
          </li>
          <li>
            <Link href="/writing" className="inline-flex min-h-11 items-center hover:text-ink">
              Writing
            </Link>
          </li>
          <li>
            <Link href="/services" className="inline-flex min-h-11 items-center hover:text-ink">
              Freelance
            </Link>
          </li>
          {profiles.map((profile) => (
            <li key={profile.href}>
              <a href={profile.href} className="inline-flex min-h-11 items-center hover:text-ink" target="_blank" rel="me noreferrer">
                {profile.label}
              </a>
            </li>
          ))}
          <li>
            <a href={site.github} className="inline-flex min-h-11 items-center hover:text-ink" target="_blank" rel="noreferrer">
              Source
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
