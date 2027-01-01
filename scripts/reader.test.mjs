// The reader in the browser against what PyTorch read, on crops from the misread project. Run after changing net.ts or reader.bin:
// node scripts/reader.test.mjs
import { readFileSync } from "node:fs";
import { load, read } from "../src/lib/reader/net.ts";

const file = readFileSync(new URL("../public/model/reader.bin", import.meta.url));
const net = load(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
const crops = JSON.parse(readFileSync(new URL("./reader.crops.json", import.meta.url), "utf8"));
const wrong = crops.filter(({ width, ink, reads }) => read(net, Float32Array.from(Buffer.from(ink, "base64"), (v) => v / 255), width).text !== reads);
if (wrong.length) throw new Error(`${wrong.length} of ${crops.length} crops read differently from PyTorch`);
console.log(`${crops.length} crops read the same as in PyTorch`);
