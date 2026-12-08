import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Course } from './types';
import { gradePracticeAnswer } from './study';

const course: Course = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../public/courses/wft-basis/course.json'), 'utf8'));

// Recomputed from each question's stated cash flows and assumptions, independently of its key.
// Keep these in sync when replacing an authored question; changing its meaning also needs a new ID.
const calculations: Record<string, number> = {
  'm03-l2-q3': (5_200_000 - 200_000) / 100_000,
  'm03-l2-r2': (40 - 36) / 40 * 100,
  'm03-l4-q2': 2_000 * 4 / 100,
  'm03-l4-r2': 1_050 / 1.05,
  'm03-l5-q1': (40 * (27 - 25) + 40 - 20) / (40 * 25) * 100,
  'm03-l5-q2': (1_000 * 3 / 100) / 750 * 100,
  'm03-l5-q3': (2_300 - 2_500 + 75 - 25) / 2_500 * 100,
  'm03-l5-r1': (4_180 - 4_000 + 60) - (4_000 * 4 / 100),
  'm04-l3-q1': 3_100 - 1_080 - 590 - 620 - 140 - 1_800 / 12,
  'm04-l3-r1': 600 * (0.95 - 0.80),
  'm04-l5-q1': 24 * 280 - 6_000,
  'm04-l5-r1': Math.min(3_200 * 0.5 / 100, 11.50),
  'm05-l1-r2': Math.min(50_000, 275_000 - 240_000),
  'm05-l2-q1': 342_000 + 13_000 - 325_000,
  'm05-l2-q3': 285_000 / 300_000 * 100,
  'm05-l2-r1': 285_000 + 16_000 + 4_000,
  'm05-l3-q1': 80_000 * 30 / 100 / 12 - 400,
  'm05-l3-r1': 1_350 * 12 / 54_000 * 100,
  'm05-l4-q1': 120_000 / 240 + (120_000 - 120_000 / 240) * 4.8 / 100 / 12,
  'm05-l4-r1': 216_000 - (216_000 / 360) * 36,
  'm05-l5-q1': 200_000 * (4.1 - 3.8) / 100 / 12,
  'm05-l5-r1': 125 * 12 / 150_000 * 100,
  'm05-l6-q1': 325_000 * 0.4 / 100,
  'm05-l6-r1': (300_000 * 0.4 / 100) / 30,
};

describe('Wft investment, credit and mortgage calculations', () => {
  it('audits every numeric practice key in the three new modules', () => {
    const numericIds = course.practice!.filter(q => /^m0[345]-/.test(q.id) && q.kind === 'number').map(q => q.id).sort();
    expect(Object.keys(calculations).sort()).toEqual(numericIds);
  });

  it.each(Object.entries(calculations))('%s agrees with the given quantities and Dutch input', (id, computed) => {
    const question = course.practice!.find(q => q.id === id);
    expect(question, `missing question ${id}`).toBeDefined();
    expect(question!.kind).toBe('number');
    expect(question!.answer).toBeCloseTo(computed, 8);
    const dutch = computed.toFixed(2).replace('.', ',');
    expect(gradePracticeAnswer(question!, dutch)).toEqual({ valid: true, correct: true });
  });
});
