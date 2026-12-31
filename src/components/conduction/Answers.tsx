import { site } from "@/content/site";
import { Questions } from "@/components/Questions";
import { Rail } from "./Rail";

export function Answers() {
  const { answers } = site.conduction;
  return (
    <section id="answers" aria-labelledby="answers-title" className="relative py-[8vh]">
      <Rail />
      <div className="near-line">
        <h2 id="answers-title" data-light="text" className="display rise text-[clamp(2.3rem,1.6rem+2.8vw,4.4rem)] text-ink">
          {answers.title}
        </h2>
        <div className="mt-12">
          <Questions name="answers" level={3} home items={answers.items} />
        </div>
      </div>
    </section>
  );
}
