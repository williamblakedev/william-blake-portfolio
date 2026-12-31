import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const font = (file: string) => readFile(join(process.cwd(), "src/assets", file));

/** The hero cable as a still: fibres that start apart and close up into the line. Seeded, so every build draws the same one. */
function cable() {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const { width: W, height: H } = size;
  const lx = W - 110;
  // The hero's own curve: in from the left, over, and straight down.
  const fibre = () => {
    const [a, b, c] = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5];
    return `M-90 ${H * 0.86 + a * 190}C${W * 0.36} ${H * 0.76 + b * 230} ${lx + c * 26} ${H * 0.44 + b * 40} ${lx + a * 5} ${H + 10}`;
  };
  const paths = Array.from({ length: 150 }, (_, i) => {
    const d = fibre();
    if (i % 5) return `<path d="${d}" stroke="#ece6da" stroke-opacity="${(0.05 + rnd() * 0.13).toFixed(2)}"/>`;
    return `<path d="${d}" stroke="#ff7a2e" stroke-opacity="0.07" stroke-width="7"/><path d="${d}" stroke="#ff9a5c" stroke-opacity="${(0.35 + rnd() * 0.45).toFixed(2)}" stroke-width="1.5"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" fill="none">${paths.join("")}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** Every share image: words top left, the cable running underneath and off the page. */
export async function shareImage({ kicker, title, line, photo }: { kicker: string; title: string; line: string; photo?: string }) {
  const [display, text, face] = await Promise.all([
    font("archivo-expanded-800.ttf"),
    font("archivo-500.ttf"),
    photo ? readFile(join(process.cwd(), "public/images", photo)) : null,
  ]);
  const fontSize = photo ? 92 : title.length > 60 ? 58 : title.length > 38 ? 66 : 76;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0b0a08", color: "#ece6da", padding: "60px 64px", fontFamily: "Text" }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={cable()} width={size.width} height={size.height} style={{ position: "absolute", top: 0, left: 0 }} />
        <div style={{ display: "flex", flexDirection: "column", width: photo ? 760 : 1010 }}>
          <div style={{ fontSize: 21, letterSpacing: 3.4, textTransform: "uppercase", color: "#ff7a2e" }}>{kicker}</div>
          <div style={{ marginTop: 26, fontFamily: "Display", fontSize, lineHeight: 0.98, letterSpacing: -fontSize * 0.035 }}>{title}</div>
          <div style={{ marginTop: 24, maxWidth: 680, fontSize: 27, lineHeight: 1.35, color: "#bdb6a9" }}>{line}</div>
        </div>
        {face ? (
          // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
          <img src={`data:image/jpeg;base64,${face.toString("base64")}`} width={260} height={260} style={{ position: "absolute", top: 60, right: 64, borderRadius: 10 }} />
        ) : null}
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Display", data: display, weight: 800 },
        { name: "Text", data: text, weight: 500 },
      ],
    },
  );
}
