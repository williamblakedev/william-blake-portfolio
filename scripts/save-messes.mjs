// node scripts/save-messes.mjs [origin] : asks the running site to untangle each ready-made mess, and saves the answers.
import fs from "node:fs";
const origin = process.argv[2] ?? "http://localhost:3100";
const file = new URL("../src/content/messes.json", import.meta.url);
const all = JSON.parse(fs.readFileSync(file, "utf8"));
for (const m of all) {
  const t = Date.now();
  const r = await fetch(`${origin}/api/untangle`, { method: "POST", headers: { "Content-Type": "application/json", Origin: origin }, body: JSON.stringify({ mess: m.mess }) });
  if (!r.ok) throw new Error(`${m.name}: ${r.status} ${await r.text()}`);
  m.answer = await r.json();
  console.log(m.name, `${Date.now() - t} ms`, JSON.stringify(m.answer, null, 1));
}
fs.writeFileSync(file, `${JSON.stringify(all, null, 2)}\n`);
