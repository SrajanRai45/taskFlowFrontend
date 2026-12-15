import { describe, expect, it } from 'vitest';
import {
  computeElapsedSeconds,
  formatDurationHHMMSS,
  formatHumanDuration,
  parseUtcTimestampMs,
} from './time';

describe('time utilities', () => {
  it('parses naive ISO timestamps as UTC', () => {
    const naive = parseUtcTimestampMs('2026-12-15T10:00:00');
    const explicit = parseUtcTimestampMs('2026-12-15T10:00:00Z');
    expect(naive).toBe(explicit);
  });

  it('computes drift-free elapsed seconds and clamps negative values to 0', () => {
    const started = '2026-12-15T10:00:00Z';
    const later = Date.parse('2026-12-15T10:02:05Z');
    const earlier = Date.parse('2026-12-15T09:59:50Z');

    expect(computeElapsedSeconds(started, later)).toBe(125);
    expect(computeElapsedSeconds(started, earlier)).toBe(0);
  });

  it('formats durations as HH:MM:SS and human-readable strings', () => {
    expect(formatDurationHHMMSS(0)).toBe('00:00:00');
    expect(formatDurationHHMMSS(3665)).toBe('01:01:05');
    expect(formatHumanDuration(42)).toBe('42s');
    expect(formatHumanDuration(125)).toBe('2m 5s');
    expect(formatHumanDuration(5400)).toBe('1h 30m');
  });
});
