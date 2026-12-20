import Link from "next/link";
import { site } from "@/content/site";

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-rule">
      <div className="col-wide flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="readout text-ink-3">
          {site.name} · {site.location}
        </p>
        <ul className="readout flex flex-wrap gap-x-6 gap-y-2 text-ink-2">
          <li>
            <Link href="/writing" className="hover:text-ink">
              Writing
            </Link>
          </li>
          <li>
            <Link href="/services" className="hover:text-ink">
              Freelance
            </Link>
          </li>
          <li>
            <a href={site.linkedin} className="hover:text-ink" target="_blank" rel="noreferrer">
              LinkedIn
            </a>
          </li>
          <li>
            <a href={site.githubProfile} className="hover:text-ink" target="_blank" rel="noreferrer">
              GitHub
            </a>
          </li>
          <li>
            <a href={site.github} className="hover:text-ink" target="_blank" rel="noreferrer">
              Source
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
