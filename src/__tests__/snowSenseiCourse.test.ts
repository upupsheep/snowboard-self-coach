import { describe, expect, it } from 'vitest';
import {
  getCourseCardById,
  SNOW_SENSEI_CARDS,
  SNOW_SENSEI_COURSE_META,
  SNOW_SENSEI_TOTAL_UNITS,
} from '../data/snowSenseiCourse';

describe('Snow Sensei course cards dataset', () => {
  it('covers all 6 chapters and all 39 units across 10 cards', () => {
    expect(SNOW_SENSEI_CARDS).toHaveLength(10);
    expect(SNOW_SENSEI_TOTAL_UNITS).toBe(39);
    expect(SNOW_SENSEI_COURSE_META.totalUnits).toBe(39);

    const chapters = new Set(SNOW_SENSEI_CARDS.map((c) => c.chapterNo));
    expect(Array.from(chapters).sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('satisfies app schema constraints on every card', () => {
    const cardIds = new Set<string>();
    const unitKeys = new Set<string>();
    const mistakeIds = new Set<string>();
    const drillIds = new Set<string>();

    for (const card of SNOW_SENSEI_CARDS) {
      expect(cardIds.has(card.id)).toBe(false);
      cardIds.add(card.id);

      expect(card.goal.trim().length).toBeGreaterThan(10);
      expect(card.coachCue.trim().length).toBeGreaterThan(5);
      expect(card.keyPoints.length).toBeGreaterThanOrEqual(3);
      expect(card.keyPoints.length).toBeLessThanOrEqual(5);
      expect(card.mistakes.length).toBeGreaterThanOrEqual(1);
      expect(card.drills.length).toBeGreaterThanOrEqual(1);
      expect(card.units.length).toBeGreaterThanOrEqual(1);
      expect(card.sourceUrl).toBe('https://seeds.com.tw/my-courses/snowsensei');

      for (const m of card.mistakes) {
        expect(mistakeIds.has(m.id)).toBe(false);
        mistakeIds.add(m.id);
        expect(m.mistake.length).toBeGreaterThan(0);
        expect(m.whyItHappens.length).toBeGreaterThan(0);
        expect(m.fixTip.length).toBeGreaterThan(0);
      }

      for (const d of card.drills) {
        expect(drillIds.has(d.id)).toBe(false);
        drillIds.add(d.id);
        expect(d.steps.length).toBeGreaterThanOrEqual(1);
        expect(d.targetReps.length).toBeGreaterThan(0);
      }

      for (const u of card.units) {
        expect(unitKeys.has(u.key)).toBe(false);
        unitKeys.add(u.key);
        expect(u.title.length).toBeGreaterThan(0);
        expect(u.duration).toMatch(/^\d{2}:\d{2}$/);
      }
    }

    expect(getCourseCardById(SNOW_SENSEI_CARDS[0].id)?.id).toBe(
      SNOW_SENSEI_CARDS[0].id
    );
  });
});
