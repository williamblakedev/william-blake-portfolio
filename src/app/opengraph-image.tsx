import { site } from "@/content/site";
import { shareImage } from "@/lib/share/image";

export { contentType, size } from "@/lib/share/image";
export const alt = "William Blake — Software Engineer, Applied AI";

export default function OpenGraphImage() {
  return shareImage({
    kicker: "Software Engineer · Applied AI · Auckland",
    title: site.name,
    line: "Building LLM agents, apps and data pipelines.",
    photo: site.headshot.src.replace("/images/", ""),
  });
}
