// node scripts/save-messes.mjs [origin] [figures] : asks the running site to untangle each ready-made mess, and saves the answers.
// With "figures" it only adds the drawings, and leaves the answers as they are.
import fs from "node:fs";
const origin = process.argv[2] ?? "http://localhost:3100";
const only = process.argv[3] === "figures";
const file = new URL("../src/content/messes.json", import.meta.url);
const all = JSON.parse(fs.readFileSync(file, "utf8"));
for (const m of all) {
  const t = Date.now();
  const r = await fetch(`${origin}/api/untangle`, { method: "POST", headers: { "Content-Type": "application/json", Origin: origin }, body: JSON.stringify({ mess: m.mess }) });
  if (!r.ok) throw new Error(`${m.name}: ${r.status} ${await r.text()}`);
  const [answer, figure] = (await r.text()).trim().split("\n").map((l) => JSON.parse(l));
  answer.figure = figure;
  if (!answer.figure) throw new Error(`${m.name}: no drawing came back`);
  m.answer = only ? { ...m.answer, figure: answer.figure } : answer;
  console.log(m.name, `${Date.now() - t} ms`, JSON.stringify(m.answer, null, 1));
}
fs.writeFileSync(file, `${JSON.stringify(all, null, 2)}\n`);
