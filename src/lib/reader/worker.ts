import { load, read } from "./net";

// Reads off the main thread, so dragging stays smooth on a slow phone.
const net = fetch("/model/reader.bin").then(async (r) => {
  if (!r.ok) throw new Error(`reader.bin: ${r.status}`);
  return load(await r.arrayBuffer());
});

self.onmessage = async (e: MessageEvent<{ id: number; x: Float32Array; width: number }>) => {
  const { id, x, width } = e.data;
  try {
    self.postMessage({ id, ...read(await net, x, width) });
  } catch {
    self.postMessage({ id, failed: true });
  }
};
