import { topEnergy } from "@/content/work";
import { shareImage } from "@/lib/share/image";

export { contentType, size } from "@/lib/share/image";
export const alt = `${topEnergy.name}: ${topEnergy.title}`;

export default function OpenGraphImage() {
  return shareImage({
    kicker: topEnergy.name,
    title: topEnergy.title,
    line: "Training a model to spot damaged power poles.",
  });
}
