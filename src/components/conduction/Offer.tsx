import { site } from "@/content/site";
import { Mess } from "../untangle/Mess";
import { Rail } from "./Rail";

/** Where the hero's line lands: a page to put the messy part on. */
export function Offer() {
  return (
    <section id="mess" aria-label={site.conduction.mess.section} className="offer relative">
      <Rail />
      <div className="col-wide relative">
        <Mess />
      </div>
    </section>
  );
}
