/** How a finished session was timed, for the results screen. */
export interface SessionTiming {
  mode: 'classic' | 'sprint';
  /** How long the session ran, in milliseconds (a sprint's full time limit if it ran out). */
  elapsedMs: number;
  /** A sprint's time limit, in milliseconds. */
  limitMs?: number;
  /** A sprint that ended because every life was lost. */
  outOfLives?: boolean;
}

/** "0:42", "1:05", "12:00": minutes and whole seconds, rounding down (for a running clock). */
export function formatClock(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** A countdown shows the seconds still left, rounding up, so it reads 0:00 only when time is up. */
export function formatCountdown(ms: number): string {
  return formatClock(Math.ceil(Math.max(0, ms) / 1000) * 1000);
}

/** "42.3 s" under a minute, "1:05.3" from a minute up: for a final time, to a tenth of a second. */
export function formatDuration(ms: number): string {
  const tenths = Math.max(0, Math.round(ms / 100));
  const seconds = Math.floor(tenths / 10);
  const tenth = tenths % 10;
  if (seconds < 60) return `${seconds}.${tenth} s`;
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}.${tenth}`;
}

/** "30 s", "1 min", "1 min 30 s": a sprint time limit as a label. */
export function formatLimit(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes === 0) return `${rest} s`;
  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} s`;
}
