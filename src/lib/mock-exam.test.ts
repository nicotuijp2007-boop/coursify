import { describe, expect, it } from 'vitest';
import {
  gradeMockQuestion, mockDeadline, mockExpired, mockResult, newMockAttempt, readMockAttempts,
  type MockExam, type MockQuestion,
} from './mock-exam';
import { emptyProgress, normalizeProgress } from './progress';

const question = (patch: Partial<MockQuestion> = {}): MockQuestion => ({
  id: 'q1', section: 'vc', task: 1, level: 'skill', kind: 'single',
  prompt: 'Testvraag', options: ['A', 'B', 'C', 'D', 'E'], answer: 0,
  explanation: 'Uitleg', lessonIds: ['m01-l1'], objectiveIds: ['2a.1'], sourceIds: ['test'], ...patch,
});
const set = (questions: MockQuestion[]): MockExam => ({
  id: 'mock-a', version: '2026-01-v1', title: 'Proefexamen A', description: 'Test', minutes: 120, questions,
});
const time = Date.parse('2026-12-09T10:00:00Z');

describe('Wft weighted practice-exam scoring', () => {
  it('uses the knowledge weight and the two-point conduct/skills weights', () => {
    expect(gradeMockQuestion(question({ section: 'kb' }), 0).points).toBe(1);
    expect(gradeMockQuestion(question({ section: 'pg' }), 0).points).toBe(2);
    expect(gradeMockQuestion(question(), 0).points).toBe(2);
    expect(gradeMockQuestion(question(), 1).points).toBe(0);
    expect(gradeMockQuestion(question(), '0').complete).toBe(false);
  });

  it('matches the independent CDFD published product-rule examples, before display rounding', () => {
    const q = question({ kind: 'multi', answer: [0, 1] });
    // Five options, two right: one right + one wrong => 0.733... out of two.
    expect(gradeMockQuestion(q, [0, 4]).points).toBeCloseTo(0.733333333333);
    // Both right + one wrong => 1.466... out of two.
    expect(gradeMockQuestion(q, [0, 1, 4]).points).toBeCloseTo(1.466666666667);
    expect(gradeMockQuestion(q, [0]).points).toBe(1);
    expect(gradeMockQuestion(q, [0, 1]).points).toBe(2);
    expect(gradeMockQuestion(q, [2, 3]).points).toBe(0);
    expect(gradeMockQuestion({ ...q, scoring: 'all' }, [0]).points).toBe(0);
    expect(gradeMockQuestion({ ...q, scoring: 'all' }, [0, 1]).points).toBe(2);
  });

  it('uses relative pair order, not absolute positions, for the quotient rule', () => {
    const q = question({ kind: 'order', options: ['A', 'B', 'C', 'D'], answer: [0, 1, 2, 3] });
    // Published A-B-D-C example: five correct pairs => 10/7 points.
    expect(gradeMockQuestion(q, [0, 1, 3, 2]).points).toBeCloseTo(10 / 7);
    expect(gradeMockQuestion(q, [3, 2, 1, 0]).points).toBe(0);
    expect(gradeMockQuestion(q, [0, 1, 2, 3]).points).toBe(2);
    expect(gradeMockQuestion({ ...q, scoring: 'all' }, [0, 1, 3, 2]).points).toBe(0);
    expect(gradeMockQuestion(q, [0, 1, 2]).complete).toBe(false);
  });

  it('awards proportional dropdown credit, with blank parts incomplete and explicit all-or-nothing supported', () => {
    const q = question({ kind: 'dropdown', parts: Array.from({ length: 4 }, (_, i) => ({ label: 'Deel ' + i, options: ['Ja', 'Nee'] })), answer: [0, 1, 0, 1] });
    expect(gradeMockQuestion(q, [0, 1, 1, 1]).points).toBe(1.5);
    expect(gradeMockQuestion(q, [0, -1, -1, -1])).toMatchObject({ points: 0.5, complete: false });
    expect(gradeMockQuestion({ ...q, scoring: 'all' }, [0, 1, 1, 1]).points).toBe(0);
    expect(gradeMockQuestion(q, [0, 1, 0, 1])).toMatchObject({ points: 2, complete: true, correct: true });
  });

  it('grades Dutch numeric answers at the authored rounding boundary and rejects invalid notation', () => {
    const q = question({ kind: 'number', answer: 1250.5, tolerance: 0.005, unit: 'euro' });
    expect(gradeMockQuestion(q, '1.250,50')).toMatchObject({ points: 2, complete: true });
    expect(gradeMockQuestion(q, '1250,495').points).toBe(2);
    expect(gradeMockQuestion(q, '1250,49').points).toBe(0);
    for (const bad of ['', '€ 1250,50', '1e3', '1,250.50', 'NaN']) {
      expect(gradeMockQuestion(q, bad)).toMatchObject({ points: 0, complete: false });
    }
  });

  it('never rewards repeated, out-of-range or malformed multi/order submissions', () => {
    for (const kind of ['multi', 'order'] as const) {
      const q = question({ kind, options: ['A', 'B', 'C'], answer: kind === 'multi' ? [0, 1] : [0, 1, 2] });
      for (const a of [[0, 0], [0, 1, 99], [0, -1], [0, '1'], null, {}, '0,1']) {
        expect(gradeMockQuestion(q, a)).toMatchObject({ points: 0, complete: false });
      }
    }
  });

  it('uses 42.84 out of 63 without rounding a below-threshold result into a pass', () => {
    const questions = Array.from({ length: 42 }, (_, i) => question({ id: 'q' + i, section: i < 21 ? 'kb' : i < 23 ? 'pg' : 'vc' }));
    questions[31] = question({ id: 'q31', kind: 'dropdown', parts: Array.from({ length: 25 }, (_, i) => ({ label: String(i), options: ['A', 'B'] })), answer: Array(25).fill(0) });
    const exam = set(questions), a = newMockAttempt(exam, 'timed', 'a', time);
    for (let i = 0; i < 31; i++) a.answers['q' + i] = 0;
    a.answers.q31 = Array.from({ length: 25 }, (_, i) => i < 23 ? 0 : 1);
    const result = mockResult(exam, a);
    expect(result.max).toBe(63);
    expect(result.threshold).toBeCloseTo(42.84);
    expect(result.points).toBeCloseTo(42.84);
    expect(result.passed).toBe(true);
    (a.answers.q31 as number[])[22] = 1;
    expect(mockResult(exam, a).passed).toBe(false);
    expect(mockResult(exam, a).sections.map(s => s.max)).toEqual([21, 4, 38]);
  });
});

describe('practice-exam persistence and deadlines', () => {
  it('retains the original deadline across reload, including an expired closed-page attempt', () => {
    const exam = set([question()]), a = newMockAttempt(exam, 'timed', 'a', time);
    a.answers.q1 = 1; a.flagged = ['q1']; a.current = 0;
    const later = time + 121 * 60_000;
    const saved = readMockAttempts(JSON.parse(JSON.stringify({ a })), [exam], later)[0];
    expect(saved).toEqual(a);
    expect(mockDeadline(exam, saved)).toBe(time + 120 * 60_000);
    expect(mockExpired(exam, saved, time + 120 * 60_000 - 1)).toBe(false);
    expect(mockExpired(exam, saved, time + 120 * 60_000)).toBe(true);
    expect(mockDeadline(exam, { ...saved, mode: 'untimed' })).toBeNull();
    expect(mockExpired(exam, { ...saved, mode: 'untimed' }, later)).toBe(false);
  });

  it('ignores mismatched versions and impossible timestamps without using stored grades', () => {
    const exam = set([question()]), a = newMockAttempt(exam, 'timed', 'a', time);
    a.answers.q1 = 1;
    const raw = { a: { ...a, score: 100, current: 99, flagged: ['q1', 'q1', 'gone'] },
      bad: { ...a, id: 'bad', version: 'obsolete' }, future: { ...a, id: 'future', startedAt: time + 1 },
      end: { ...a, id: 'end', submittedAt: time - 1 } };
    const read = readMockAttempts(raw, [exam], time);
    expect(read).toHaveLength(1);
    expect(read[0]).toMatchObject({ current: 0, flagged: ['q1'] });
    expect(mockResult(exam, read[0]).points).toBe(0);
    expect(readMockAttempts([], [exam], time)).toEqual([]);
  });

  it('adds an empty history to old progress without changing reading, recall or certification data', () => {
    const normalized = normalizeProgress({ lessons: { old: true }, practice: {}, certificate: { code: 'keep' } });
    expect(normalized.progress.mockAttempts).toEqual({});
    expect(normalized.progress.lessons.old).toBe(true);
    expect(normalized.progress.certificate).toEqual({ code: 'keep' });
    const P = emptyProgress(), exam = set([question()]), a = newMockAttempt(exam, 'timed', 'a', time);
    a.answers.q1 = 0; a.submittedAt = time;
    P.mockAttempts.a = a;
    expect(P.practice).toEqual({});
    expect(P.lessons).toEqual({});
    expect(P.quizBest).toEqual({});
  });
});
