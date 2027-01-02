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

// In the order they come on the home page: a claim's place here is the number on its mark.
// `claim` is the page's own words, exactly. The page won't build if it can't find them (see Claim in Working.tsx).
export const working: Working[] = [
  {
    id: "dimension-approval",
    where: "Dimension Software",
    claim: "Every change is previewed, needs a yes and can be rolled back. It’s now in use beyond the engineering team.",
    from: "My work at Dimension, and the same idea in the open on my homelab",
    links: [
      { label: "The approval demo", href: "/#ask" },
      { label: "homelab-mcp on GitHub", href: "https://github.com/williamblakedev/homelab-mcp" },
    ],
    how: "Each change is shown first, waits for a person’s yes, is logged and can be rolled back. The demo shows the approval and the undo, on made-up requests.",
    limit: "The plugin is internal, so this rests on my word. The demo’s undo is an illustration, and homelab-mcp doesn’t have one. “In use beyond the engineering team” is as I last saw it.",
    checked: "2027-01-02",
  },
  {
    id: "clinx-provenance",
    where: "Clinx",
    claim: "Clinx shows where every value came from, and asks a person when one might be wrong.",
    from: "Clinx itself. The code and the live demo are both public",
    links: [
      { label: "Try Clinx", href: "/clinx" },
      { label: "Results on GitHub", href: "https://github.com/williamblakedev/Clinx#results" },
    ],
    how: "Every value keeps its place on the page. Scans are read twice, and a row goes to a person if the readings disagree. On 300 synthetic scans, 1,357 rows skipped review and none of them were wrong.",
    limit: "That was only 29% of the rows, and a stand-in did the model’s part, so it tests the checks and not the model. No real report has been tested. It’s a demonstration, not a medical device.",
    checked: "2027-01-02",
  },
  {
    id: "health-nz-production",
    where: "Health New Zealand",
    claim: "I led the five-person team that built an app for it, from the first sessions with clinicians to the handover. Health New Zealand now runs a production version.",
    from: "The case study, and the team’s code",
    links: [
      { label: "How we built it", href: "/work/health-nz" },
      { label: "Team repo on GitHub", href: "https://github.com/Vrishab17/SpinalCordProject" },
    ],
    how: "It was a five-person AUT capstone, built with clinicians, tested on made-up data and handed over. The repo shows all five of us.",
    limit: "The repo is our proof of concept, not the version Health New Zealand runs. I can’t link to that one, so it rests on my word.",
    checked: "2027-01-02",
  },
  {
    id: "pole-95",
    where: "Top Energy",
    claim: "95% accuracy and recall on pole-imagery fault detection, measured by a partner company",
    from: "The case study: how it was trained and who measured it",
    links: [{ label: "How it was trained", href: "/work/top-energy" }],
    how: "I trained the model and helped label more than 1,000 photos. A partner company ran the tests and reported 95% accuracy and recall.",
    limit: "I’m passing on the partner’s result, not my own. Top Energy hadn’t decided to use it when I last heard.",
    checked: "2027-01-02",
  },
  {
    id: "misread-model",
    where: "Misread detector",
    claim: "It caught 97.9% of misreads on familiar scans and 76% on unfamiliar ones. Trained and tested on made-up pages only.",
    from: "The model, its dataset and the post",
    links: [
      { label: "How it works", href: "/writing/detect-ocr-misread-numbers" },
      { label: "Model on Hugging Face", href: "https://huggingface.co/williamblakedev/misread-number-detector" },
      { label: "Dataset", href: "https://huggingface.co/datasets/williamblakedev/misread-clinical-numbers" },
    ],
    how: "Two test sets were locked before training and scored once. Familiar means new pages in the same style. Unfamiliar means fonts and damage it had never seen.",
    limit: "On unfamiliar scans it missed more than half of the lost decimal points. It hasn’t been tested on a real scan, and it isn’t for clinical use.",
    checked: "2027-01-02",
  },
  {
    id: "isncsci-errors",
    where: "isncsci-mcp",
    claim: "Missing scores come back as errors, not guesses.",
    from: "The package and its code",
    links: [
      { label: "isncsci-mcp on GitHub", href: "https://github.com/williamblakedev/isncsci-mcp" },
      { label: "Score an exam", href: "/isncsci" },
    ],
    how: "The server checks that every level has a score before the algorithm runs. Leave one out and it names the gap instead of filling it.",
    limit: "If the same level is sent twice under one name, the last one wins and the server can’t tell. For education and software testing, not clinical use.",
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
