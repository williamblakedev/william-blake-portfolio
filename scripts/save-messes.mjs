// node scripts/save-messes.mjs [origin] [pieces] : asks the running site to untangle each ready-made mess, and saves the answers.
// With "pieces" it only adds what's made of them, and leaves the answers as they are.
import fs from "node:fs";
const origin = process.argv[2] ?? "http://localhost:3100";
const only = process.argv[3] === "pieces";
const file = new URL("../src/content/messes.json", import.meta.url);
const all = JSON.parse(fs.readFileSync(file, "utf8"));
for (const m of all) {
  const t = Date.now();
  const r = await fetch(`${origin}/api/untangle`, { method: "POST", headers: { "Content-Type": "application/json", Origin: origin }, body: JSON.stringify({ mess: m.mess }) });
  if (!r.ok) throw new Error(`${m.name}: ${r.status} ${await r.text()}`);
  const lines = (await r.text()).trim().split("\n").map((l) => JSON.parse(l));
  const answer = lines.find((l) => l.answer).answer;
  if (lines.at(-1).end) answer.piece = { ...lines.find((l) => l.label).label, wires: lines.flatMap((l) => l.wire ?? []) };
  if (!answer.piece) throw new Error(`${m.name}: nothing was made of it`);
  m.answer = only ? { ...m.answer, piece: answer.piece } : answer;
  console.log(m.name, `${Date.now() - t} ms`, JSON.stringify(m.answer, null, 1));
}
fs.writeFileSync(file, `${JSON.stringify(all, null, 2)}\n`);
