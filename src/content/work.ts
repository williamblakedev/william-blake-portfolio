/**
 * The case studies under /work. Everything here was confirmed by William on 2027-01-01,
 * or read from the team's code and its history. Don't add a number, a reason or a quote that wasn't.
 */
export const healthNz = {
  path: "/work/health-nz",
  name: "Health New Zealand",
  title: "Off the clipboard.",
  intro:
    "Clinicians at Health New Zealand wrote spinal cord exams out by hand, photographed the sheet and filed the photo. I led the five-person student team that built them an app to do it in.",
  facts: [
    { what: "My part", is: "Project lead, and developer" },
    { what: "When", is: "Jul 2025 to Jun 2026, as an AUT capstone" },
    { what: "Built with", is: "Next.js, React, TypeScript, Supabase" },
    { what: "Now", is: "Handed over. Health NZ runs a production version." },
  ],
  sheet: {
    label: "Right arm, motor scores",
    rows: [
      { level: "C5", muscle: "Elbow flexors", score: 5 },
      { level: "C6", muscle: "Wrist extensors", score: 4 },
      { level: "C7", muscle: "Elbow extensors", score: 4 },
      { level: "C8", muscle: "Finger flexors", score: 3 },
      { level: "T1", muscle: "Small finger abductors", score: 2 },
    ],
    written: 19,
    onPaper: "Total, written on paper",
    inApp: "Total, worked out",
    ask: "Somebody added this up by hand. Did they get it right?",
    check: "Check the sum",
    found: "It’s 18. Nothing on the paper says so.",
    changed: "The app’s total keeps up. The paper’s stays as it was written.",
    right: "Now they match, by luck. Change another score.",
    hint: "Press a score to change it.",
    again: "Start again",
    note: "Made-up scores. This is one small part of the real exam.",
  },
  before: {
    title: "What was wrong with paper",
    body: [
      "It was slow, and it stalled. The scores went onto an ASIA worksheet by hand, and a photo of it went into file storage.",
      "A wrong number was hard to spot, and checking one meant working it all out again.",
    ],
  },
  asked: {
    title: "What they asked for",
    lead: "One place for all of it: do the exam, save it, find the patient, and see every exam they’ve had.",
  },
  choices: {
    title: "How it works",
    items: [
      { title: "The sums aren’t ours.", body: "The totals and the grade come from isncsci, an open-source library built for this exam. We didn’t write our own version of rules a clinician relies on." },
      { title: "Finished means finished.", body: "An exam can be saved as a draft and picked up later. Once it’s final it’s locked. Every save is numbered, with who made it and when." },
      { title: "Someone did that.", body: "In May I moved saving and registering patients off the browser and onto the server, where each change is logged with who made it." },
      { title: "No real patients.", body: "Everything we built and tested ran on made-up data. Ours was a proof of concept, handed over with notes on what it needed before real use." },
    ],
  },
  part: {
    title: "What I did, and what I didn’t",
    body: [
      "I ran the project: the schedule, who did what, the coding standards, the documentation, and talking to the clinicians. I built much of the patient records, clinician profiles and dashboard, looked after the database, and reworked the exam screen and how it saves.",
      "It was a team’s work. The others built the first login, the PDF export, the phone layout and the body diagram that lights up with the scores. I’d built a 3D body for that, and theirs is the one in the app.",
    ],
  },
  hard: {
    title: "What was hard",
    lead: "Not the exam. Splitting the work between five people, keeping to time, and putting it all back together.",
    body: "The last day of commits had six merges in it. One of mine had to sort out four clashing parts of the app and put back a panel of drafts that had gone missing on the way.",
  },
  photoCaption: "With the Health NZ spinal cord injury assessment team.",
  next: { label: "Try the exam", href: "/isncsci", body: "I later built a working version of the exam you can use in your browser. It’s my own project, for education only." },
} as const;

export const topEnergy = {
  path: "/work/top-energy",
  name: "Top Energy",
  title: "Teaching a model what a bad pole looks like.",
  intro:
    "Top Energy runs the power lines across Northland. Its crews found damaged poles by going out and looking. In a summer there, I worked on another way: take photos, and train a model to see the damage.",
  facts: [
    { what: "My part", is: "Digital Systems Engineer, summer internship" },
    { what: "When", is: "Nov 2025 to Feb 2026" },
    { what: "Built with", is: "Azure" },
    { what: "Now", is: "With Top Energy, who hadn’t decided on it when I last heard" },
  ],
  label: {
    ask: "You do one. Find four things wrong with this pole.",
    found: (n: number) => `${n} of 4`,
    done: "That’s one photo done. We had more than 1,000.",
    show: "Show me",
    again: "Start again",
    note: "An illustration, not one of Top Energy’s photos.",
    spots: [
      { id: "arm", look: "Look at the crossarm", name: "Split crossarm" },
      { id: "cap", look: "Look at the left insulator", name: "Broken insulator" },
      { id: "brace", look: "Look at the brace", name: "Rusted brace" },
      { id: "foot", look: "Look at the foot of the pole", name: "Rot" },
    ],
  },
  before: {
    title: "One pole at a time",
    body: "Someone had to stand under each pole and spot what was wrong with it. That was slow, and things got missed.",
  },
  labels: {
    figure: "2 weeks",
    title: "Somebody had to look at every photo.",
    body: "A model only learns what someone has pointed out to it. I helped label all of the training images, more than 1,000 of them: rust, wear, cracks and any other damage a pole is known to get.",
  },
  result: {
    figure: "95%",
    title: "Accuracy and recall, and not marked by me.",
    body: "We worked with another company, which ran the tests and reported the results. Recall is the one that matters here: of the faults that were really there, how many it found.",
  },
  wrong: {
    title: "What it got wrong",
    lead: "What a pole was made of, and some of the insulators.",
  },
  also: {
    title: "The rest of the summer",
    body: "I also built integrations across SharePoint, Entra and FME that had to keep working when the source systems were messy, and wrote guides for the company’s Copilot rollout.",
  },
  next: { label: "See the poles at dusk", href: "/#grid", body: "The same idea on the home page, where you can break the poles yourself." },
} as const;
