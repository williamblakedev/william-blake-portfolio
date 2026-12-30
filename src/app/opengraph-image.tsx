import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/content/site";

export const alt = "William Blake — Software Engineer, Applied AI";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const photo = await readFile(join(process.cwd(), "public", site.headshot.src));
  const photoSrc = `data:image/jpeg;base64,${photo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0b0a08",
          color: "#ece6da",
          padding: 72,
        }}
      >
        <img
          src={photoSrc}
          alt=""
          width={300}
          height={300}
          style={{ position: "absolute", top: 140, right: 72, borderRadius: 12 }}
        />
        <div
          style={{
            display: "flex",
            fontSize: 22,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: "#ff7a2e",
            fontWeight: 600,
          }}
        >
          Software Engineer · Applied AI · Auckland
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: -2 }}>
            William Blake
          </div>
          <div
            style={{
              marginTop: 18,
              maxWidth: 570,
              fontSize: 28,
              lineHeight: 1.4,
              color: "#a8a195",
            }}
          >
            I build AI for work where mistakes matter. Then I try to break it.
          </div>
        </div>
      </div>
    ),
    size,
  );
}
