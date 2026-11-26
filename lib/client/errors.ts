/**
 * lib/client/errors.ts
 *
 * Extracts clean, user-friendly error messages from Convex and client errors.
 */

export function getReadableErrorMessage(
  err: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (!(err instanceof Error) || !err.message) {
    return fallback;
  }

  let msg = err.message;

  // Strip Convex wrapper prefix: "[CONVEX M(...)] [Request ID: ...] Server Error Uncaught Error: ..."
  const uncaughtMarker = "Uncaught Error:";
  const uncaughtIdx = msg.indexOf(uncaughtMarker);
  if (uncaughtIdx !== -1) {
    msg = msg.slice(uncaughtIdx + uncaughtMarker.length);
  } else {
    msg = msg.replace(/^\[CONVEX [^\]]+\]\s*/i, "");
    msg = msg.replace(/^\[Request ID: [^\]]+\]\s*/i, "");
    msg = msg.replace(/^Server Error\s*/i, "");
  }

  // Strip trailing stack trace ("at handler (...)" or newline stack)
  const atHandlerIdx = msg.indexOf(" at ");
  if (atHandlerIdx !== -1) {
    msg = msg.slice(0, atHandlerIdx);
  }
  const newlineIdx = msg.indexOf("\n");
  if (newlineIdx !== -1) {
    msg = msg.slice(0, newlineIdx);
  }

  const cleaned = msg.trim();
  return cleaned.length > 0 ? cleaned : fallback;
}
