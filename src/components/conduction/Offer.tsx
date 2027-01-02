import { site } from "@/content/site";
import { Mess } from "../untangle/Mess";
import { Rail } from "./Rail";

/** Where the hero's line lands: three messy parts to pull straight. */
export function Offer() {
  return (
    <section id="mess" aria-label={site.conduction.mess.section} className="offer relative">
      <Rail />
      <div className="col-wide relative">
        <Mess part="knots" />
      </div>
    </section>
  );
}
