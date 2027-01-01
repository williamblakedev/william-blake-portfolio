import Link from "next/link";
import { big, CaseHead, meta, text } from "@/components/work/CaseHead";
import { LabelPole } from "@/components/work/LabelPole";
import { topEnergy as c } from "@/content/work";
import { site } from "@/content/site";

const description =
  "Training a model to find damage in photos of Top Energy’s power poles: two weeks of labelling, 95% accuracy and recall, and what it still got wrong.";

export const metadata = meta(c, `Finding faults in power poles at Top Energy — ${site.name}`, description);

export default function TopEnergyPage() {
  return (
    <main id="main" className="col-wide page-top">
      <CaseHead study={c} description={description}>
        <LabelPole />
      </CaseHead>

      <section aria-labelledby="before" className="near-text mt-32">
        <h2 id="before" className={big}>
          {c.before.title}
        </h2>
        <p className="process !mt-7">{c.before.body}</p>
      </section>

      <div className="mt-24">
        {[c.labels, c.result].map((r) => (
          <section key={r.figure} data-line="rule" className="far-row">
            {/* Its heading comes first for screen readers, though the number is on the left. */}
            <div className="past-line order-2 self-end">
              <h2 className="org !text-[1.5rem]">{r.title}</h2>
              <p className={`mt-5 ${text}`}>{r.body}</p>
            </div>
            <p className={`display path-figure order-1 ${r.figure.length > 4 ? "is-words" : ""}`}>{r.figure}</p>
          </section>
        ))}
      </div>

      <section aria-labelledby="wrong" className="near-text mt-24">
        <h2 id="wrong" className={big}>
          {c.wrong.title}
        </h2>
        <p className="process !mt-7">{c.wrong.lead}</p>
      </section>

      <section aria-labelledby="also" className="near-text mt-28">
        <h2 id="also" className={big}>
          {c.also.title}
        </h2>
        <p className={`mt-6 max-w-[40rem] ${text}`}>{c.also.body}</p>
      </section>

      <div className="near-text mt-28">
        <p className={`max-w-[36rem] ${text}`}>{c.next.body}</p>
        <Link href={c.next.href} data-line-end="link" className="go mt-6">
          {c.next.label}
        </Link>
        <p className="mt-8 text-[1.0625rem]">
          <Link href="/work/health-nz" className="link inline-flex min-h-11 items-center">
            Next: Health New Zealand’s spinal cord exams
          </Link>
        </p>
      </div>
    </main>
  );
}
