"use client";

import { useSyncExternalStore } from "react";
import { site } from "@/content/site";
import { setSound, soundOn, soundOnServer, watchSound } from "@/lib/sound";

/** Off until asked. Only where there's room for it, and only if there's a line to hear. */
export function SoundSwitch() {
  const on = useSyncExternalStore(watchSound, soundOn, soundOnServer);
  const { hero } = site.conduction;
  return (
    <button type="button" className="sound gl-room readout" aria-pressed={on} aria-label={hero.sound} onClick={() => setSound(!on)}>
      <span key={on ? "on" : "off"}>{on ? hero.soundOn : hero.soundOff}</span>
    </button>
  );
}
