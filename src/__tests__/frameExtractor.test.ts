import { describe, expect, it } from 'vitest';
import {
  computeSampleTimestamps,
  MAX_ANALYSIS_EDGE,
  normalizeClipRange,
} from '../lib/analysis/frameExtractor';

describe('frameExtractor clip range sampling', () => {
  it('uses 960px analysis edge cap to improve medium/far resort detection', () => {
    expect(MAX_ANALYSIS_EDGE).toBe(960);
  });

  it('samples 8 timestamps evenly inside the user-selected trim range', () => {
    const timestamps = computeSampleTimestamps(13.1, 8, { startSec: 8.5, endSec: 13.0 });
    expect(timestamps).toHaveLength(8);
    expect(timestamps[0]).toBeGreaterThanOrEqual(8.5);
    expect(timestamps[7]).toBeLessThanOrEqual(13.0);
    // Monotonically increasing
    for (let i = 1; i < timestamps.length; i += 1) {
      expect(timestamps[i]).toBeGreaterThan(timestamps[i - 1]);
    }
  });

  it('clamps out-of-bounds trim inputs safely to [0, durationSec]', () => {
    const range = normalizeClipRange(12, { startSec: -2, endSec: 25 });
    expect(range.startSec).toBe(0);
    expect(range.endSec).toBe(12);
    expect(range.rangeDurationSec).toBe(12);
  });
});
