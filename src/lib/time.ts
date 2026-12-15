/**
 * Parses an ISO timestamp string as UTC milliseconds.
 * Appends 'Z' when the string has a time component but omits an explicit timezone offset.
 */
export function parseUtcTimestampMs(iso: string): number {
  const trimmed = iso.trim();
  const hasTime = trimmed.includes('T') || trimmed.includes(' ');
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  const normalized = hasTime && !hasTimezone ? `${trimmed.replace(' ', 'T')}Z` : trimmed;
  const parsed = Date.parse(normalized);
  return Number.isNaN(parsed) ? Date.now() : parsed;
}

/**
 * Drift-free elapsed seconds calculation from an authoritative backend started_at timestamp.
 */
export function computeElapsedSeconds(startedAt: string, nowMs: number = Date.now()): number {
  const startedMs = parseUtcTimestampMs(startedAt);
  return Math.max(0, Math.floor((nowMs - startedMs) / 1000));
}

/**
 * Formats a non-negative integer duration in seconds as HH:MM:SS.
 */
export function formatDurationHHMMSS(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;
  return [hours, minutes, seconds].map((unit) => String(unit).padStart(2, '0')).join(':');
}

/**
 * Formats seconds into a compact human-readable label (e.g. "1h 25m", "14m 05s", "42s").
 */
export function formatHumanDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  if (minutes > 0) {
    return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
  }
  return `${seconds}s`;
}

/**
 * Formats an ISO timestamp for display in local time.
 */
export function formatLocalTime(iso: string): string {
  const ms = parseUtcTimestampMs(iso);
  return new Date(ms).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}
