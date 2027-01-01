import { site } from "@/content/site";
import { shareImage } from "@/lib/share/image";

export { contentType, size } from "@/lib/share/image";
export const alt = "Hand over the job. Keep the yes. AI assistants for small businesses in New Zealand";

export default function OpenGraphImage() {
  return shareImage({
    kicker: `Freelance, ${site.name}`,
    title: "Hand over the job. Keep the yes.",
    line: "AI assistants for small businesses in New Zealand.",
  });
}
