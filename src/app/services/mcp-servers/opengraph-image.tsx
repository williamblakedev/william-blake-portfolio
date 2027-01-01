import { site } from "@/content/site";
import { shareImage } from "@/lib/share/image";

export { contentType, size } from "@/lib/share/image";
export const alt = "Custom MCP servers for New Zealand businesses";

export default function OpenGraphImage() {
  return shareImage({
    kicker: `Freelance, ${site.name}`,
    title: "Custom MCP servers for New Zealand businesses.",
    line: "Read-only by default. You approve every change.",
  });
}
