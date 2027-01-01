import { site } from "@/content/site";
import { shareImage } from "@/lib/share/image";

export { contentType, size } from "@/lib/share/image";
export const alt = `About ${site.name}, software engineer in Auckland`;

export default function OpenGraphImage() {
  return shareImage({
    kicker: "About",
    title: site.name,
    line: "Software engineer in Auckland, New Zealand, working on applied AI.",
    photo: site.headshot.src.replace("/images/", ""),
  });
}
