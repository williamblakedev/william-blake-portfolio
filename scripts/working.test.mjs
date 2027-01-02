// node --test scripts/working.test.mjs : every claim's working is filled in, and points somewhere known
import assert from "node:assert/strict";
import test from "node:test";
import { formatChecked, working, workingById, workingNo } from "../src/content/working.ts";

const HOSTS = ["github.com", "huggingface.co", "www.npmjs.com", "williamblake.dev"];

test("ids are unique, and safe to use as anchors", () => {
  assert.equal(new Set(working.map((w) => w.id)).size, working.length);
  for (const w of working) assert.match(w.id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

for (const [i, w] of working.entries()) {
  test(w.id, () => {
    for (const k of ["where", "claim", "from", "how", "limit"]) assert.ok(w[k].trim(), `${k} is empty`);
    // A real day, not only the right shape: 2027-02-30 would roll over.
    assert.match(w.checked, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(new Date(`${w.checked}T00:00:00Z`).toISOString().slice(0, 10), w.checked);
    assert.ok(w.links.length >= 1 && w.links.length <= 3, "1 to 3 links");
    for (const l of w.links) {
      assert.ok(l.label.trim(), "a link has no label");
      // Cards are used on more than one page, so "#ask" alone would only work on the home page.
      if (!/^\/(?!\/)/.test(l.href)) {
        const u = new URL(l.href);
        assert.equal(u.protocol, "https:");
        assert.ok(HOSTS.includes(u.host), `unknown host ${u.host}`);
      }
    }
    assert.equal(workingById(w.id), w);
    assert.equal(workingNo(w.id), i + 1);
  });
}

test("an unknown id throws", () => {
  assert.throws(() => workingById("nope"));
  assert.throws(() => workingNo("nope"));
});
test("dates read the same everywhere", () => assert.equal(formatChecked("2027-01-02"), "2 Jan 2027"));
