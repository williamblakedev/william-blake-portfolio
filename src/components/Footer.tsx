import Link from "next/link";
import { site } from "@/content/site";

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-rule">
      <div className="col-wide flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="readout text-ink-3">
          {site.name} · {site.location}
        </p>
        <ul className="readout flex flex-wrap gap-x-6 text-ink-2">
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
          <li>
            <a href={site.linkedin} className="inline-flex min-h-11 items-center hover:text-ink" target="_blank" rel="noreferrer">
              LinkedIn
            </a>
          </li>
          <li>
            <a href={site.githubProfile} className="inline-flex min-h-11 items-center hover:text-ink" target="_blank" rel="noreferrer">
              GitHub
            </a>
          </li>
          <li>
            <a href={site.huggingFace} className="inline-flex min-h-11 items-center hover:text-ink" target="_blank" rel="noreferrer">
              Hugging Face
            </a>
          </li>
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
