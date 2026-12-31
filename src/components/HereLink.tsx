"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** A link that knows when you're already on its page, or on one below it. */
export function HereLink({ href, ...rest }: { href: string; className?: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const here = pathname === href ? "page" : pathname.startsWith(`${href}/`) ? "true" : undefined;
  return <Link href={href} aria-current={here} {...rest} />;
}
