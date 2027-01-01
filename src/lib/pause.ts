/** Lets the browser answer a tap or a scroll between two pieces of work. */
export function pause() {
  const { scheduler } = window as { scheduler?: { yield?: () => Promise<void> } };
  return scheduler?.yield?.() ?? new Promise<void>((done) => setTimeout(done, 0));
}
