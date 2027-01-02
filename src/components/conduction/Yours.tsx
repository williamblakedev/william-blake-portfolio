import { site } from "@/content/site";
import { Mess } from "../untangle/Mess";
import { Rail } from "./Rail";

/** The hero's offer, made again once the work has been seen: an empty page for someone's own messy part. */
export function Yours() {
  return (
    <section id="yours" aria-label={site.conduction.mess.yoursSection} className="yours relative">
      <Rail />
      <div className="col-wide relative">
        <Mess part="box" />
      </div>
    </section>
  );
}
