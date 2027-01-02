"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/** How long the page has to be still before a film starts. */
const STILL_MS = 140;

/** A silent recording of the real tool. It plays while it's on screen, and can be paused. */
export function Film({ name, label, title, w = 1440, h = 900 }: { name: string; label: string; /** What it shows, for the button. */ title: string; w?: number; h?: number }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const stopped = useRef(false);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    stopped.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Starting a film holds up the next frame, so it waits for a pause in the scrolling. Its picture is there until then.
    let timer = 0;
    const wait = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        window.removeEventListener("scroll", wait);
        // Low-power mode can refuse. The button is there for that.
        if (!stopped.current) v.play().catch(() => {});
      }, STILL_MS);
    };
    const leave = () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", wait);
    };
    const io = new IntersectionObserver(
      (entries) => {
        leave();
        if (!entries[entries.length - 1].isIntersecting) return v.pause();
        window.addEventListener("scroll", wait, { passive: true });
        wait();
      },
      { threshold: 0.25 },
    );
    io.observe(v);
    return () => {
      leave();
      io.disconnect();
    };
  }, []);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    stopped.current = !v.paused;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  return (
    <div>
      <div className={`film ${h > w ? "is-tall" : ""}`}>
        {/* Not a poster: a film hidden at this size would still download that. A lazy picture waits until it's near the screen. */}
        <Image src={`/work/${name}.webp`} alt="" fill unoptimized className="film-still" />
      <video
        ref={video}
        width={w}
        height={h}
        muted
        loop
        playsInline
        preload="none"
        aria-label={label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      >
        <source src={`/work/${name}.mp4`} type="video/mp4" />
      </video>
      </div>
      <button type="button" onClick={toggle} className="film-btn label text-ink-2" aria-label={`${playing ? "Pause" : "Play"} the recording of ${title}`}>
        {playing ? <span key="pause">Pause</span> : <span key="play">Play</span>}
      </button>
    </div>
  );
}
