// Reads the header of a post file. Plain JS so both the site and scripts/check-post.mjs can use it.
//
//   ---
//   title: What it says
//   description: One specific sentence for search results, 70 to 160 characters.
//   published: 2026-12-20
//   updated: 2027-01-01      Optional. Only for a real change to the text, not a typo or a header.
//   tags: MCP, TypeScript
//   search: What people type  Optional. The title for search results, up to 60 characters. The page keeps `title`.
//   figure: 132              Optional. The number or word the post turns on, set large in lists.
//   ---

const KEYS = ["title", "description", "published", "updated", "tags", "figure", "search"];

/** @param {string} text @param {string} name File name, for error messages. */
export function parsePost(text, name) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text);
  if (!match) throw new Error(`${name}: must start with a --- header`);

  /** @type {Record<string, string>} */
  const fields = {};
  for (const line of match[1].split(/\r?\n/)) {
    const at = line.indexOf(":");
    const key = line.slice(0, at).trim();
    const value = line.slice(at + 1).trim();
    if (at < 1 || !KEYS.includes(key)) throw new Error(`${name}: unexpected header line "${line}"`);
    if (key in fields) throw new Error(`${name}: "${key}" is set twice`);
    if (/^["']/.test(value)) throw new Error(`${name}: don't put quotes around "${key}"`);
    fields[key] = value;
  }
  for (const key of ["title", "description", "published", "tags"]) {
    if (!fields[key]) throw new Error(`${name}: "${key}" is missing`);
  }
  for (const key of ["published", "updated"]) {
    if (key === "updated" && !fields.updated) continue;
    const day = new Date(`${fields[key]}T00:00:00Z`);
    if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== fields[key]) {
      throw new Error(`${name}: "${key}" must be a real date, as YYYY-MM-DD`);
    }
  }
  if (fields.updated && fields.updated < fields.published) throw new Error(`${name}: "updated" is before "published"`);
  return {
    title: fields.title,
    description: fields.description,
    published: fields.published,
    updated: fields.updated ?? "",
    tags: fields.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
    figure: fields.figure ?? "",
    search: fields.search ?? "",
    body: match[2].trim(),
  };
}
