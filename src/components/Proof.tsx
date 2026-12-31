import Link from "next/link";

export type ProofItem = { value: string; label: string; link?: { label: string; href: string } };

/** What backs a row up, on the far side of the line. */
export function Proof({ value, label, link }: ProofItem) {
  return (
    <div className="past-line">
      <p className="display text-[clamp(2.4rem,1.7rem+1.7vw,3.4rem)] text-signal">{value}</p>
      <p className="mt-4 max-w-[20rem] text-[1.0625rem] leading-snug text-ink-2">{label}</p>
      {link ? (
        <p className="mt-4 text-base">
          <Link href={link.href} className="link">
            {link.label}
          </Link>
        </p>
      ) : null}
    </div>
  );
}
