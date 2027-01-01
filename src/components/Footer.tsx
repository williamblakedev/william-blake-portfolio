import { HereLink } from "@/components/HereLink";
import { profiles, site } from "@/content/site";

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-rule">
      <div className="col-wide flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="readout text-ink-3">
          {site.name}, {site.location}
        </p>
        <ul className="readout flex flex-wrap gap-x-6 text-ink-2">
          <li>
            <HereLink href="/about" className="nav-link inline-flex min-h-11 items-center">About</HereLink>
          </li>
          <li>
            <HereLink href="/cv" className="nav-link inline-flex min-h-11 items-center">CV</HereLink>
          </li>
          <li>
            <HereLink href="/writing" className="nav-link inline-flex min-h-11 items-center">Writing</HereLink>
          </li>
          <li>
            <HereLink href="/services" className="nav-link inline-flex min-h-11 items-center">Freelance</HereLink>
          </li>
          <li>
            <HereLink href="/services/mcp-servers" className="nav-link inline-flex min-h-11 items-center">MCP servers</HereLink>
          </li>
          {profiles.map((profile) => (
            <li key={profile.href}>
              <a href={profile.href} className="nav-link inline-flex min-h-11 items-center" target="_blank" rel="me noreferrer">
                {profile.label}
              </a>
            </li>
          ))}
          <li>
            <a href={site.github} className="nav-link inline-flex min-h-11 items-center" target="_blank" rel="noreferrer">
              Source
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
