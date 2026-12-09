import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Course } from './types';
import { gradePracticeAnswer } from './study';

const course: Course = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../public/courses/wft-basis/course.json'), 'utf8'));
const cents = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

// Recomputed from the actual prompts, independently of the authored JSON answer fields.
const calculations: Record<string, number> = {
  'm06-l1-q3': 18_000 * 0.02,
  'm06-l2-q3': 1_200 * (1 - 0.40) - 75,
  'm06-l3-q3': 150 * 1_800 + 30_000,
  'm06-l4-q3': Math.min(900, 700) + 200 - 75,
  'm06-l7-q3': Math.min(4_500 - 200, 4_000),
  'm06-l8-q1': 96_000 / 1_200,
  'm07-l3-q2': Math.min(500, 385 - 140),
  'm07-l3-r1': (Math.min(700, 385 + 500) - 15 * 12) - Math.min(700, 385),
  'm07-l4-q1': (4_200 - 2_520) / 4_200 * 100,
  'm07-l4-r1': 3_300 * 0.75,
  'm07-l5-q3': 80_000 * 0.30,
  'm07-l5-r2': (8 - 3) * 2_000,
  'm07-l6-q1': 44 * 2,
  'm07-l6-r1': (2_600 - 1_250 - 750) * 12,
  'm07-l7-q2': 125_000 - (5 - 1) * 10_000,
  'm07-l8-q2': (38_000 - 17_000) * 0.016,
  'm07-l8-r1': (52_000 - 17_000) * 0.15,
  'm08-l3-q2': 300 / 400 * 6_000,
  'm08-l4-q3': 5_100 - 250,
  'm08-l5-q1': 72_000 / 90_000 * 15_000,
  'm08-l5-r1': 48_000 * 9_000 / 6_000,
  'm08-l5-r2': Math.min(5_300 - 600, 4_800),
  'm08-l6-q1': cents((600 + 15) * 1.21),
  'm08-l6-r1': cents(96.80 - 96.80 / 1.21),
  'm08-l6-r2': cents(2.5 * 96 * 1.21),
  'm08-l8-q3': cents(365 * 122 / 365 * 1.21),
  'm08-l9-q2': Math.min(12_000 * 100_000 / 125_000, 9_000) - 400,
  'm09-l1-q3': (4_300 - 400) - (3_500 + 250),
  'm09-l2-q3': (120_000 - 20_000) / 2 + 12_000 - 3_000,
  'm09-l4-q3': 180_000 / 3 / 2,
  'm09-l4-r1': 120_000 * 0.25,
  'm09-l5-q3': (360_000 / 2 + 60_000) / 3,
  'm09-l5-r1': 240_000 / 4 / 2,
  'm09-l6-q3': 42_000 - 29_000 - 3_000,
  'm09-l7-q3': 2_000 + 12_500 - 3_500,
  'm09-l8-q3': 2_200 + 1_800 - 3_000,
  'm10-l1-q2': 8_200 - 1_700,
  'm10-l1-r2': 34_000 + 6_000 + 3_000 + 1_050 - 5_000,
  'm10-l2-q1': cents(38_883 * 0.3575 + (45_000 - 38_883) * 0.3756),
  'm10-l2-r1': 14_000 - (17_400 - 4_100),
  'm10-l3-q1': 420_000 * 0.0035,
  'm10-l3-r1': cents((1_400 - 400) * (1 - 0.71867)),
  'm10-l3-r2': 450_000 - (300_000 - 220_000),
  'm10-l4-q2': cents(68_843 * 0.245 + (80_000 - 68_843) * 0.31),
  'm10-l4-r1': 4_900 - 3_000,
  'm10-l4-r2': 60_000 - 1_000 - 40_000,
  'm10-l5-q2': 100_000 - (13_800 - 3_800) - 59_357,
  'm10-l5-q3': cents((120_000 - 59_357) * 0.0128 * 0.36),
  'm10-l5-r1': (2_000 - 672) + (30_000 - 26_715),
  'm10-l6-q1': 900 + 250 - 300 - 150,
  'm10-l6-r1': 48_000 - 40_000 - 5_000 + 500,
  'm10-l7-q1': Math.min(6_000, 4_200),
  'm10-l7-q3': 50_000 * 0.20,
  'm10-l7-r1': 20 + 3,
  'm10-l8-q2': Math.min(190_000, 200_000, 175_000),
  'm10-l8-q3': 120_000 - 90_000,
  'm10-l8-r1': (250_000 - 207_500) / 250_000 * (250_000 - 150_000),
  'm10-l9-q1': cents((30_000 - 6_908) * 0.10),
  'm10-l9-q2': cents(158_669 * 0.10 + (220_000 - 26_230 - 158_669) * 0.20),
  'm11-l8-q3': 250_000 * 0.35,
  'm11-l9-q3': cents(480 * 0.18),
  'm11-l10-q1': cents(3.5 * 120 + 45),
  'm11-l10-r1': cents(16 * 24 - (2 * 140 + 75)),
  'm12-l2-q1': 18 * 50 + 7 * 20 + 6 * 5,
  'm12-l2-r1': cents(285 + 2.50),
  'm12-l2-r2': 1_200 - (20 * 50 + 8 * 20),
  'm12-l4-q1': 3_850 - 3_120 - 360 / 3,
  'm12-l4-q2': 9_600 - (2_880 - 480),
  'm12-l4-r1': (10_000 - (8_800 - 600)) / 12,
};

describe('Wft insurance, family, tax, service and integrated calculations', () => {
  it('audits every numeric practice key in modules06–12', () => {
    const ids = course.practice!.filter(q => /^(m0[6-9]|m1[0-2])-/.test(q.id) && q.kind === 'number').map(q => q.id).sort();
    expect(Object.keys(calculations).sort()).toEqual(ids);
  });

  it.each(Object.entries(calculations))('%s agrees with the quantities, rounding and Dutch input', (id, computed) => {
    const q = course.practice!.find(q => q.id === id);
    expect(q, id).toBeDefined();
    expect(q!.kind).toBe('number');
    expect(q!.answer).toBeCloseTo(computed, 8);
    expect(gradePracticeAnswer(q!, computed.toFixed(2).replace('.', ','))).toEqual({ valid: true, correct: true });
    if (q!.tolerance && q!.tolerance <= 0.005) {
      expect(gradePracticeAnswer(q!, (computed + 0.01).toFixed(2).replace('.', ','))).toEqual({ valid: true, correct: false });
    }
  });
});
