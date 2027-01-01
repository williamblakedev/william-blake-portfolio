import { site } from "@/content/site";
import { shareImage } from "@/lib/share/image";

export { contentType, size } from "@/lib/share/image";
export const alt = `${site.name}’s CV`;

export default function OpenGraphImage() {
  return shareImage({
    kicker: "CV",
    title: `${site.name}’s CV`,
    line: "Experience, projects and skills.",
    photo: site.headshot.src.replace("/images/", ""),
  });
}
