import { site } from "@/content/site";
import { Rail } from "./Rail";

export function Answers() {
  const { answers } = site.conduction;
  return (
    <section id="answers" aria-labelledby="answers-title" className="relative py-[12vh]">
      <Rail />
      <div className="col-text">
        <h2 id="answers-title" data-light="text" className="display rise text-[clamp(2.3rem,1.6rem+2.8vw,4.4rem)] text-ink">
          {answers.title}
        </h2>
        <div className="mt-12">
          {answers.items.map((item) => (
            <div key={item.question} className="rise border-t border-rule py-8">
              <h3 className="font-display text-[1.4rem] leading-tight font-bold tracking-tight text-ink [font-variation-settings:'wdth'_112]">
                {item.question}
              </h3>
              <p className="mt-3 text-[1.05rem] leading-relaxed text-ink-2">{item.answer}</p>
              {"links" in item && (
                <p className="mt-3 flex gap-6 text-base">
                  {item.links.map((link) => (
                    <a key={link.href} href={link.href} className="link" rel={link.href === site.linkedin ? "me" : undefined}>
                      {link.label}
                    </a>
                  ))}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
