import Image from "next/image";
import Link from "next/link";
import { site } from "@/content/site";
import { Rail } from "./Rail";

/** The line opens into the photo, as wide as the page, and comes out underneath. */
export function Background() {
  const edu = site.experience.find((e) => e.kind === "education");
  const { background } = site.conduction;
  return (
    <section id="background" aria-labelledby="background-title" className="relative pb-[5vh]">
      <Rail />
      {edu && "image" in edu ? (
        <div className="photo-open">
          <Image src={edu.image} alt={edu.imageAlt} width={1920} height={960} // Phones show only its middle, so there it's wider than the screen.
            sizes="(min-width: 900px) 100vw, 200vw" className="photo" />
        </div>
      ) : null}
      {/* Everything beside the photo's foot, so the two are read together. */}
      <div className="col-wide far-row is-plain">
        <div className="max-w-[46rem]">
          <h2 id="background-title" data-light="text" className="display rise text-[clamp(2.3rem,1.4rem+3.4vw,5.2rem)] text-ink">
            {background.title}
          </h2>
          <p className="prose-body rise mt-6">{background.tools}</p>
          <p className="prose-body rise mt-4">{background.poet}</p>
        </div>
        <div className="past-line rise">
          {edu ? (
            <>
              <p className="font-display text-[1.25rem] leading-snug font-semibold text-ink [font-variation-settings:'wdth'_105]">{edu.org}</p>
              <p className="mt-2 text-[1.0625rem] text-ink-2">
                {edu.role}, <span className="whitespace-nowrap">{edu.dates}</span>
              </p>
            </>
          ) : null}
          <p className="mt-5 text-[1.0625rem] leading-relaxed text-ink-2">
            {background.freelance}{" "}
            <Link href="/services" className="link">
              What I can build for you
            </Link>
            , including{" "}
            <Link href="/services/mcp-servers" className="link">
              custom MCP servers
            </Link>
          </p>
          <p className="mt-4 text-[1.0625rem]">
            <Link href="/about" className="link">
              More about me, and where to find me online
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
