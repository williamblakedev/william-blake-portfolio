import { site } from "@/content/site";
import { shareImage } from "@/lib/share/image";

export { contentType, size } from "@/lib/share/image";
export const alt = `Writing by ${site.name}`;

export default function OpenGraphImage() {
  return shareImage({
    kicker: `Writing, ${site.name}`,
    title: "How models fail, and how to test them.",
    line: "Notes on applied AI, and what I build around it.",
  });
}
