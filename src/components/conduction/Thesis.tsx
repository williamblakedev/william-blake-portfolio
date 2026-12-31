import { site } from "@/content/site";
import { Rail } from "./Rail";

export function Thesis() {
  const { thesis } = site.conduction;
  return (
    <section aria-label="What I do" className="relative py-[14vh] min-[900px]:py-[17vh]">
      <Rail />
      <div className="col-wide">
        <p className="near-text display rise text-[clamp(2.5rem,1rem+5.6vw,7.4rem)] text-ink" data-light="text">
          {thesis.line}
        </p>
      </div>
    </section>
  );
}
