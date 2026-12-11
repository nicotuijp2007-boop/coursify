import { describe, expect, it } from 'vitest';
import { gradePracticeAnswer, parsePracticeNumber, readPracticeAttempts, recentlyAssisted, reviewQueue, studyConcepts, STUDY_DAY, type PracticeAttempt, type PracticeQuestion } from './study';

const question = (changes: Partial<PracticeQuestion> = {}): PracticeQuestion => ({
  id: 'lesson-a', lessonId: 'l1', conceptId: 'budget', objectiveIds: ['2a.1'], familyId: 'household-a',
  kind: 'number', role: 'lesson', prompt: '<p>Bereken het overschot.</p>', answer: 250,
  explanation: '<p>2400 − 1750 − 400 = 250.</p>', sourceIds: ['cdfd'], ...changes,
});
const learn = question();
const reviewA = question({ id: 'review-a', role: 'review', familyId: 'household-b', answer: 300 });
const reviewB = question({ id: 'review-b', role: 'review', familyId: 'household-c', answer: 400 });
const questions = [learn, reviewA, reviewB];
const start = Date.parse('2026-12-08T10:00:00Z');
const attempt = (q: PracticeQuestion, offset: number, changes: Partial<PracticeAttempt> = {}): PracticeAttempt => ({
  id: `${q.id}-${offset}`, questionId: q.id, conceptId: q.conceptId, familyId: q.familyId,
  at: new Date(start + offset).toISOString(), correct: true, assisted: false, mode: q.role, answer: q.answer, ...changes,
});

describe('Dutch numeric input and practice grading', () => {
  it('distinguishes blank/malformed values from a valid zero', () => {
    for (const value of ['', ' ', null, undefined, true, [], {}, '€250', '250%', '1e3', '2+2', '1..2', '2,5,0', 'NaN', 'Infinity', '.', ',', '9007199254740993']) {
      expect(parsePracticeNumber(value), String(value)).toBeNull();
    }
    expect(parsePracticeNumber('0')).toBe(0);
    expect(gradePracticeAnswer(question({ answer: 0 }), '').valid).toBe(false);
    expect(gradePracticeAnswer(question({ answer: 0 }), '0').correct).toBe(true);
  });

  it('accepts explicit Dutch decimals/grouping and ordinary decimal points', () => {
    expect(parsePracticeNumber(' 1250,50 ')).toBe(1250.5);
    expect(parsePracticeNumber('1250.50')).toBe(1250.5);
    expect(parsePracticeNumber('1.250,50')).toBe(1250.5);
    expect(parsePracticeNumber('100.000')).toBe(100000);
    expect(parsePracticeNumber('1.234.567,89')).toBe(1234567.89);
    expect(parsePracticeNumber('1,250')).toBe(1.25);
    expect(parsePracticeNumber('-25,75')).toBe(-25.75);
    expect(parsePracticeNumber('+250')).toBe(250);
    expect(parsePracticeNumber('1,250.50')).toBeNull();
    expect(parsePracticeNumber('1.23.456')).toBeNull();
  });

  it('uses the authored tolerance including exact boundaries, without accepting real errors', () => {
    const q = question({ answer: 1.1, tolerance: 0.1 });
    expect(gradePracticeAnswer(q, '1,2').correct).toBe(true);
    expect(gradePracticeAnswer(q, '1,201').correct).toBe(false);
    expect(gradePracticeAnswer(question({ answer: 0.3 }), 0.1 + 0.2).correct).toBe(true);
    expect(gradePracticeAnswer(question({ tolerance: -1 }), '250').valid).toBe(false);
  });

  it('checks one valid option and exact multiple-select sets, independent of order', () => {
    const q = question({ kind: 'single', options: ['A', 'B', 'C'], answer: 1 });
    expect(gradePracticeAnswer(q, 1).correct).toBe(true);
    expect(gradePracticeAnswer(q, 0)).toEqual({ valid: true, correct: false });
    for (const value of [null, '', '1', 3, -1, 0.5, [1]]) expect(gradePracticeAnswer(q, value).valid).toBe(false);
    const m = question({ kind: 'multi', options: ['A', 'B', 'C', 'D'], answer: [0, 2] });
    expect(gradePracticeAnswer(m, [2, 0]).correct).toBe(true);
    expect(gradePracticeAnswer(m, [0]).correct).toBe(false);
    expect(gradePracticeAnswer(m, [0, 1, 2]).correct).toBe(false);
    expect(gradePracticeAnswer(m, []).valid).toBe(false);
    expect(gradePracticeAnswer(m, [0, 0, 2]).valid).toBe(false);
    expect(gradePracticeAnswer(m, [0, 4]).valid).toBe(false);
  });
});

describe('saved practice validation', () => {
  it('ignores malformed, future, unknown and inconsistent records without crashing', () => {
    const good = attempt(learn, 0);
    const invalid = [null, {}, { ...good, id: 'future', at: new Date(start + 1).toISOString() },
      { ...good, id: 'date', at: 'not-a-date' }, { ...good, id: 'unknown', questionId: 'deleted' },
      { ...good, id: 'family', familyId: 'invented' }, { ...good, id: 'answer', answer: '' },
      { ...good, id: 'false-grade', answer: 10 }, { ...good, id: 'hint-flag', assisted: 'no' }];
    expect(readPracticeAttempts({ good, ...Object.fromEntries(invalid.map((v, i) => [`bad-${i}`, v])) }, questions, start)).toEqual([good]);
    expect(readPracticeAttempts([good, good], questions, start)).toEqual([good]);
    expect(readPracticeAttempts(undefined, questions, start)).toEqual([]);
  });

  it('treats recent feedback or hint exposure as assistance even after navigation', () => {
    expect(recentlyAssisted(learn, [attempt(learn, 0)], questions, start + 5000)).toBe(true);
    expect(recentlyAssisted(reviewA, [attempt(learn, 0)], questions, start + 5000)).toBe(false);
    expect(recentlyAssisted(learn, [], questions, start + 5000, new Date(start).toISOString())).toBe(true);
    expect(recentlyAssisted(learn, [attempt(learn, 0)], questions, start + STUDY_DAY)).toBe(false);
    expect(recentlyAssisted(learn, [], questions, start, new Date(start + 1000).toISOString())).toBe(false);
  });
});

describe('review eligibility and transparent learning evidence', () => {
  it('does not ask about unread lessons; reading unlocks review without proving learning', () => {
    expect(reviewQueue(questions, {}, { now: start })).toEqual([]);
    const queue = reviewQueue(questions, {}, { now: start, completedLessonIds: ['l1'] });
    expect(queue).toHaveLength(1);
    expect(queue[0].reason).toBe('first-review');
    expect(queue[0].question.id).toBe('review-a');
    expect(queue[0].concept.status).toBe('unseen');
    expect(queue[0].concept.independentCorrect).toBe(0);
  });

  it('schedules a first independent success after one day and chooses an unseen review family', () => {
    const history = [attempt(learn, 0)];
    expect(reviewQueue(questions, history, { now: start + STUDY_DAY - 1 })).toEqual([]);
    const queue = reviewQueue(questions, history, { now: start + STUDY_DAY });
    expect(queue).toHaveLength(1);
    expect(queue[0].question.id).toBe('review-a');
    expect(queue[0].concept.status).toBe('practised');
    expect(queue[0].concept.dueAt).toBe(start + STUDY_DAY);
  });

  it('does not count same-day or identical-family success as delayed retention', () => {
    const sameDay = [attempt(learn, 0), attempt(reviewA, 1000)];
    expect(studyConcepts(questions, sameDay, { now: start + 1000 })[0].status).toBe('practised');
    // Midnight alone is not a meaningful gap.
    const midnight = Date.parse('2026-12-08T22:59:00Z');
    const acrossMidnight = [attempt(learn, midnight - start), attempt(reviewA, midnight - start + 120000)];
    expect(studyConcepts(questions, acrossMidnight, { now: midnight + 120000 })[0].status).toBe('practised');
    const sameFamily = question({ id: 'same-family', role: 'review' });
    expect(studyConcepts([...questions, sameFamily], [attempt(learn, 0), attempt(sameFamily, STUDY_DAY)], { now: start + STUDY_DAY })[0].status).toBe('practised');
  });

  it('requires varied, delayed independent evidence and expands the interval', () => {
    const history = [attempt(learn, 0), attempt(reviewA, STUDY_DAY)];
    const evidence = studyConcepts(questions, history, { now: start + STUDY_DAY })[0];
    expect(evidence.status).toBe('retained');
    expect(evidence.independentCorrect).toBe(2);
    expect(evidence.dueAt).toBe(start + 4 * STUDY_DAY);
    expect(evidence.question?.id).toBe('review-b');
    expect(reviewQueue(questions, history, { now: start + 4 * STUDY_DAY })[0].question.id).toBe('review-b');
  });

  it('withdraws retained status after a new difficulty and schedules a short repair', () => {
    const history = [attempt(learn, 0), attempt(reviewA, STUDY_DAY),
      attempt(reviewB, 4 * STUDY_DAY, { correct: false, answer: 999 })];
    const now = start + 4 * STUDY_DAY;
    const evidence = studyConcepts(questions, history, { now })[0];
    expect(evidence.status).toBe('practised');
    expect(evidence.independentCorrect).toBe(0);
    expect(evidence.reason).toBe('repair');
    expect(evidence.dueAt).toBe(now + 600000);
    expect(reviewQueue(questions, history, { now })).toEqual([]);
    expect(reviewQueue(questions, history, { now: now + 600000 })).toHaveLength(1);
  });

  it('does not promote assisted successes, repeat clicks or old evidence', () => {
    const hinted = [attempt(learn, 0), attempt(reviewA, STUDY_DAY, { assisted: true })];
    const assisted = studyConcepts(questions, hinted, { now: start + STUDY_DAY })[0];
    expect(assisted.status).toBe('practised');
    expect(assisted.dueAt).toBe(start + 2 * STUDY_DAY);
    expect(reviewQueue(questions, hinted, { now: start + STUDY_DAY + 600000 })).toEqual([]);
    expect(reviewQueue(questions, hinted, { now: start + 2 * STUDY_DAY })).toHaveLength(1);
    const history = [attempt(learn, 0), attempt(reviewA, STUDY_DAY)];
    const repeat = attempt(reviewA, STUDY_DAY + 1000);
    expect(studyConcepts(questions, [...history, repeat], { now: start + STUDY_DAY + 1000 })[0].dueAt).toBe(start + 4 * STUDY_DAY);
    expect(studyConcepts(questions, history, { now: start + 32 * STUDY_DAY })[0].status).toBe('practised');
    const distant = [attempt(learn, 0), attempt(reviewA, 32 * STUDY_DAY)];
    expect(studyConcepts(questions, distant, { now: start + 32 * STUDY_DAY })[0].status).toBe('practised');
  });

  it('keeps distinct concepts and lesson eligibility separate, with one queued item per concept', () => {
    const other = question({ id: 'other', conceptId: 'privacy', lessonId: 'l2', familyId: 'data-a', role: 'review' });
    const queue = reviewQueue([...questions, other], {}, { now: start, completedLessonIds: new Set(['l1']) });
    expect(queue.map(x => x.concept.conceptId)).toEqual(['budget']);
    const full = reviewQueue([...questions, other], {}, { now: start, completedLessonIds: ['l1', 'l2'] });
    expect(full).toHaveLength(2);
    expect(studyConcepts([learn], [attempt(learn, 0)], { now: start + 2 * STUDY_DAY })[0].dueAt).toBeNull();
  });
});
