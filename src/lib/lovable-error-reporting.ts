// Telemetry removed for the public build: errors are only logged to the console.
export function reportLovableError(error: unknown, _context: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  console.error(error);
}
