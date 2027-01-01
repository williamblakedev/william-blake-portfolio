import { healthNz } from "@/content/work";
import { shareImage } from "@/lib/share/image";

export { contentType, size } from "@/lib/share/image";
export const alt = `${healthNz.name}: ${healthNz.title}`;

export default function OpenGraphImage() {
  return shareImage({
    kicker: healthNz.name,
    title: healthNz.title,
    line: "An app for spinal cord exams that were done on paper, built by a five-person student team.",
  });
}
