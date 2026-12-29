import { describe, expect, it } from 'vitest';
import { LEARNING_STAGES } from '../data/stages';
import {
  buildInitialProgress,
  evaluateProgression,
  getRiderRank,
  resolveDailyChallenge,
} from '../lib/progression';

describe('progression engine', () => {
  it('unlocks Stages 1-5 and Stage 8 for refresher preset', () => {
    const progress = buildInitialProgress('has_s_turn_refresher');
    const byId = new Map(progress.map((p) => [p.stageId, p]));

    expect(byId.get('stage-1-falling-leaf')?.status).toBe('unlocked');
    expect(byId.get('stage-4-s-turn')?.status).toBe('unlocked');
    expect(byId.get('stage-5-speed-control')?.status).toBe('unlocked');
    expect(byId.get('stage-6-active-edge')?.status).toBe('locked');
    expect(byId.get('stage-7-basic-carving')?.status).toBe('locked');
    expect(byId.get('stage-8-switch-butter')?.status).toBe('unlocked');
  });

  it('unlocks only Stage 1 for beginner preset and auto-unlocks Stage 2 when Stage 1 is completed', () => {
    const initial = buildInitialProgress('beginner');
    expect(initial.find((p) => p.stageId === 'stage-1-falling-leaf')?.status).toBe('unlocked');
    expect(initial.find((p) => p.stageId === 'stage-2-j-turn')?.status).toBe('locked');

    const stage1 = LEARNING_STAGES[0];
    const updated = initial.map((p) =>
      p.stageId === 'stage-1-falling-leaf'
        ? { ...p, checkedItemIds: stage1.selfCheckItems.map((c) => c.id) }
        : p
    );

    const evaluated = evaluateProgression(updated, []);
    expect(evaluated.find((p) => p.stageId === 'stage-1-falling-leaf')?.status).toBe('completed');
    expect(evaluated.find((p) => p.stageId === 'stage-2-j-turn')?.status).toBe('unlocked');
  });

  it('deterministically resolves a daily challenge for a given date', () => {
    const progress = buildInitialProgress('has_s_turn_refresher');
    const a = resolveDailyChallenge(progress, null, '2026-12-29');
    const b = resolveDailyChallenge(progress, null, '2026-12-29');

    expect(a.state.drillId).toBe(b.state.drillId);
    expect(a.state.date).toBe('2026-12-29');
  });

  it('computes rider rank milestones accurately from completed stage count', () => {
    expect(getRiderRank(0).level).toBe(1);
    expect(getRiderRank(1).level).toBe(2);
    expect(getRiderRank(2).level).toBe(3);
    expect(getRiderRank(4).level).toBe(4);
    expect(getRiderRank(6).level).toBe(5);
    expect(getRiderRank(8).level).toBe(6);
  });
});
