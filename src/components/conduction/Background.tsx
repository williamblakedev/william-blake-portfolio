import Image from "next/image";
import Link from "next/link";
import { site } from "@/content/site";
import { Rail } from "./Rail";

export function Background() {
  const edu = site.experience.find((e) => e.kind === "education");
  const { background } = site.conduction;
  return (
    <section id="background" aria-labelledby="background-title" className="relative py-[8vh]">
      <Rail />
      <div className="col-text">
        <h2 id="background-title" data-light="text" className="display rise text-[clamp(2.3rem,1.6rem+2.8vw,4.4rem)] text-ink">
          {background.title}
        </h2>

        {edu ? (
          <div className="rise mt-14 grid gap-8 sm:max-[899px]:grid-cols-[1fr_11rem] min-[1200px]:grid-cols-[1fr_11rem]">
            <div>
              <p className="font-display text-[0.95rem] font-semibold text-ink [font-variation-settings:'wdth'_105]">{edu.org}</p>
              <p className="mt-1 text-[0.95rem] text-ink-2">
                {edu.role} <span className="text-ink-3">·</span> <span className="whitespace-nowrap">{edu.dates}</span>
              </p>
              <ul className="prose-body mt-6 space-y-3 !text-[1.05rem]">
                {edu.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </div>
            {"image" in edu && edu.image ? (
              <div data-light="photo" data-branch="edge" className="w-44">
              <Image
                src={edu.image}
                alt={edu.imageAlt}
                width={480}
                height={600}
                sizes="11rem"
                className="photo aspect-[4/5] w-44 object-cover"
              />
              </div>
            ) : null}
          </div>
        ) : null}

        <p className="rise prose-body mt-14 max-w-[36rem]">{background.tools}</p>

        <p className="rise mt-10 text-base text-ink-2">
          {background.freelance}{" "}
          <Link href="/services" className="link">
            What I can build for you
          </Link>
        </p>

        <p className="rise mt-4 text-base">
          <Link href="/about" className="link">
            More about me, and where to find me online
          </Link>
        </p>
      </div>
    </section>
  );
}
