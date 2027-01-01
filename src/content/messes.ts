import saved from "./messes.json";
import type { Answer } from "@/lib/untangle/answer";

/** Ready-made messes, all invented. Their answers are real ones, saved by `scripts/save-messes.mjs`. */
export const messes = saved as unknown as { name: string; mess: string; answer: Answer }[];
