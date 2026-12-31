import Image from "next/image";
import Link from "next/link";
import { site } from "@/content/site";
import { Rail } from "./Rail";

export function Background() {
  const edu = site.experience.find((e) => e.kind === "education");
  const { background } = site.conduction;
  return (
    <section id="background" aria-labelledby="background-title" className="relative py-[12vh]">
      <Rail />
      <div className="col-wide over-grid">
        <div className="self-center">
          <h2 id="background-title" data-light="text" className="display rise text-[clamp(2.6rem,1.6rem+3.6vw,5.4rem)] text-ink">
            {background.title}
          </h2>
          {edu ? (
            <div className="rise mt-10">
              <p className="font-display text-[1.25rem] font-semibold text-ink [font-variation-settings:'wdth'_105]">{edu.org}</p>
              <p className="mt-2 text-[1.0625rem] text-ink-2">
                {edu.role} <span className="text-ink-3">·</span> <span className="whitespace-nowrap">{edu.dates}</span>
              </p>
            </div>
          ) : null}
          <p className="rise prose-body mt-8">{background.tools}</p>
          <p className="rise prose-body mt-5">{background.poet}</p>
          <p className="rise mt-8 text-[1.0625rem] leading-relaxed text-ink-2">
            {background.freelance}{" "}
            <Link href="/services" className="link">
              What I can build for you
            </Link>
          </p>
          <p className="rise mt-5 text-[1.0625rem]">
            <Link href="/about" className="link">
              More about me, and where to find me online
            </Link>
          </p>
        </div>
        {edu && "image" in edu ? (
          // The line goes in behind the top of the photo and comes out underneath.
          <div data-light="photo" className="over-line rise max-[899px]:-order-1">
            <Image src={edu.image} alt={edu.imageAlt} width={1920} height={960} // The photo is twice as wide as it is tall, and only its middle shows.
              sizes="(min-width: 900px) 90vw, 225vw" className="photo aspect-[4/5] w-full object-cover" />
          </div>
        ) : null}
      </div>
    </section>
  );
}
