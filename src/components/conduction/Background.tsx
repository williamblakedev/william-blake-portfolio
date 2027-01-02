import Image from "next/image";
import Link from "next/link";
import { site } from "@/content/site";
import { Rail } from "./Rail";

/** Who's behind it, lit from the side the line is on. */
export function Background() {
  const edu = site.experience.find((e) => e.kind === "education");
  const { background } = site.conduction;
  return (
    <section id="background" aria-labelledby="background-title" className="relative scroll-mt-[2vh] pt-[14vh] pb-[5vh]">
      <Rail />
      <div className="col-wide far-row is-plain">
        <div className="who">
          <div>
            <h2 id="background-title" data-light="text" className="display rise text-[clamp(2.3rem,1.4rem+3.4vw,5.2rem)] text-ink">
              {background.title}
            </h2>
            <p className="prose-body rise mt-6">{background.tools}</p>
            <p className="prose-body rise mt-4">{background.poet}</p>
          </div>
          <Image src={background.portrait.src} alt={background.portrait.alt} width={960} height={1200} sizes="(min-width: 900px) 26vw, 82vw" data-branch="edge" className="who-photo" />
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
          <p className="mt-4">
            <Link href="/about" className="way">
              More about me
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
