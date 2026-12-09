import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Course } from './types';
import { gradeMockQuestion } from './mock-exam';

const course: Course = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../public/courses/wft-basis/course.json'), 'utf8'));
const questions = (course.mockExams ?? []).flatMap(exam => exam.questions);
const cents = (n: number) => Math.round((n + Math.abs(n) * Number.EPSILON * 4) * 100) / 100;

// Recomputed from each complete client dossier, without using the authored answer field.
const calculations: Record<string, number> = {
  'mock-a-24': 4_350 - 2_150 - 120 * 52 / 12 - 1_260 / 12 - 225 / 3,
  'mock-a-25': cents(8_200 - 7_500 * 1.024 ** 2),
  'mock-a-26': (48 * 178 - 7_200) - (36 * 225 - 7_200),
  'mock-a-28': cents(((246 + 54) * 0.90 * 9 / 12 + 7) * 1.21),
  'mock-a-29': Math.min(17_600 * 240_000 / 320_000 - 450, 13_000),
  'mock-a-30': cents(484 * 146 / 365),
  'mock-a-31': (13_400 + 7_600 + 2_000 + 280_000) - (212_000 + 5_200 + 650),
  'mock-a-32': 624_000 / 2 + (624_000 / 2 + 48_000) / 3,
  'mock-b-24': cents(48_000 / 60 + (48_000 - 6 * (48_000 / 60)) * 0.045 / 12),
  'mock-b-25': 3_600 + 1_104 * 17_000 / 23_000 - Math.floor(389_000 * 0.0035),
  'mock-b-27': 45 + Math.max(0, 480 + 190 - (385 + 500 - 265)),
  'mock-b-28': 36_000 / 12 * 0.40 * (18 / 30 + 1),
  'mock-b-29': Math.floor((6_500 - 620) / (4_700 - 3_100)),
  'mock-b-30': 10_500 - (Math.floor(38_883 * 0.3575) + Math.floor((46_350 - 38_883) * 0.3756) - 6_500),
  'mock-b-31': Math.floor((130_000 - 90_000) / 130_000 * (130_000 - 20 * 12 * 250)),
  'mock-b-33': cents((3 - 2.5) * 78 * 1.21),
};

describe('Original Wft mock-exam calculation audit', () => {
  it('covers every numeric question in both sets', () => {
    expect(questions.length).toBe(84);
    expect(Object.keys(calculations).sort()).toEqual(questions.filter(q => q.kind === 'number').map(q => q.id).sort());
  });

  it.each(Object.entries(calculations))('%s agrees with the dossier, units and rounding', (id, computed) => {
    const q = questions.find(q => q.id === id);
    expect(q, id).toBeDefined();
    expect(q!.kind).toBe('number');
    expect(q!.answer).toBeCloseTo(computed, 8);
    expect(gradeMockQuestion(q!, computed.toFixed(2).replace('.', ','))).toMatchObject({ complete: true, correct: true });
    if (q!.tolerance && q!.tolerance <= 0.005) {
      expect(gradeMockQuestion(q!, (computed + 0.01).toFixed(2).replace('.', ',')).correct).toBe(false);
    }
  });
});
