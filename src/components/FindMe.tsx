import Link from "next/link";
import { profiles, site } from "@/content/site";

/** Where else I am, said as a sentence. The handle is the same nearly everywhere. */
export function FindMe({ className = "" }: { className?: string }) {
  const at = (label: (typeof profiles)[number]["label"]) => (
    <a href={profiles.find((p) => p.label === label)!.href} className="link whitespace-nowrap" target="_blank" rel="me noreferrer">
      {label}
    </a>
  );
  return (
    <p className={className}>
      I&rsquo;m {site.handle} on {at("GitHub")}, {at("Hugging Face")}, {at("DEV")} and {at("npm")}, and{" "}
      <span className="whitespace-nowrap">{profiles[0].handle}</span> on {at("LinkedIn")}. My research ID is on {at("ORCID")}, and there&rsquo;s a{" "}
      <Link href="/cv" className="link whitespace-nowrap">
        CV
      </Link>{" "}
      too.
    </p>
  );
}
