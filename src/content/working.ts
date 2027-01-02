export type Working = {
  id: string;
  where: string;
  claim: string;
  from: string;
  links: { label: string; href: string }[];
  how: string;
  limit: string;
  checked: string;
};

export const working: Working[] = [
  {
    id: "pole-95",
    where: "Top Energy",
    claim: "95% accuracy and recall on pole-imagery fault detection, measured by a partner company",
    from: "The case study: how it was trained and who measured it",
    links: [{ label: "How it was trained", href: "/work/top-energy" }],
    how: "I trained the model and helped label the images. A partner company then measured 95% accuracy and recall.",
    limit: "Measured by the partner, not by me. As of January 2027 Top Energy had not decided to use it.",
    checked: "2027-01-02",
  },
];

export function workingById(id: string): Working {
  const w = working.find((w) => w.id === id);
  if (!w) throw new Error(`Unknown working: ${id}`);
  return w;
}

export function workingNo(id: string): number {
  const i = working.findIndex((w) => w.id === id);
  if (i < 0) throw new Error(`Unknown working: ${id}`);
  return i + 1;
}

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatChecked(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${months[month - 1]} ${year}`;
}
