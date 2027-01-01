import { LIMITS } from "@/lib/untangle/answer";
import { untangle, type Line } from "@/lib/untangle/ask";

export const maxDuration = 60;

// Each server keeps its own count, so these slow abuse down. The hard stop is the spend limit on the API key itself.
const EACH = { most: 6, ms: 10 * 60_000 };
const daily = Number(process.env.UNTANGLE_DAILY ?? 150);
const DAY = { most: Number.isFinite(daily) ? daily : 150, ms: 24 * 60 * 60_000 };
const seen = new Map<string, { n: number; until: number }>();

function over(key: string, { most, ms }: { most: number; ms: number }) {
  const now = Date.now();
  if (seen.size > 5000) for (const [k, v] of seen) if (v.until < now) seen.delete(k);
  const s = seen.get(key);
  if (!s || s.until < now) {
    seen.set(key, { n: 1, until: now + ms });
    return most < 1;
  }
  return ++s.n > most;
}

const no = (why: "off" | "busy" | "size" | "failed", status: number) => Response.json({ why }, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return no("off", 503);
  // Only this site's own page may ask.
  const from = req.headers.get("origin");
  if (!from || !URL.canParse(from) || new URL(from).host !== req.headers.get("host")) return no("failed", 403);

  // The largest honest request is well under this, whatever the script it's written in.
  if (Number(req.headers.get("content-length") ?? 0) > 16_000) return no("size", 413);
  const raw = await req.text();
  if (raw.length > 16_000) return no("size", 413);
  let mess: unknown;
  try {
    mess = JSON.parse(raw)?.mess;
  } catch {
    return no("failed", 400);
  }
  if (typeof mess !== "string" || mess.trim().length < LIMITS.min || mess.length > LIMITS.max) return no("size", 400);

  const who = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (over(who, EACH) || over("everyone", DAY)) return no("busy", 429);

  try {
    const gone = new AbortController();
    // Anything made before the answer is ready waits for it.
    const early: Line[] = [];
    let send = (line: Line) => void early.push(line);
    const got = await untangle(mess, AbortSignal.any([req.signal, gone.signal]), (line) => send(line));
    if (!got) return no("failed", 502);
    const body = new ReadableStream({
      async start(out) {
        // One thing to a line: the answer, then each piece of wire as it's bent.
        send = (line) => void (gone.signal.aborted || out.enqueue(new TextEncoder().encode(`${JSON.stringify(line)}\n`)));
        send({ answer: got.answer });
        // If it's already come to nothing, there's no sense showing the start of it.
        const last = early.at(-1);
        (last && "end" in last && !last.end ? [last] : early).forEach((line) => send(line));
        await got.rest;
        if (!gone.signal.aborted) out.close();
      },
      cancel: () => gone.abort(),
    });
    return new Response(body, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
  } catch (e) {
    // The kind of error only: its message could repeat what was pasted.
    if (!req.signal.aborted) console.error("untangle:", e instanceof Error ? e.name : "unknown", (e as { status?: number }).status ?? "");
    return no("failed", 502);
  }
}
