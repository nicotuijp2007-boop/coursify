import { parsePracticeNumber } from './study';

/** Original practice exams. Keys are public teaching content, never a protected examination bank. */
export interface MockQuestion {
  id: string;
  section: 'kb' | 'pg' | 'vc';
  task?: 1 | 2;
  level?: 'knowledge' | 'skill' | 'competence' | 'conduct';
  kind: 'single' | 'multi' | 'number' | 'dropdown' | 'order';
  prompt: string;
  case?: string;
  options?: string[];
  parts?: { label: string; options: string[] }[];
  answer: number | number[];
  scoring?: 'partial' | 'all';
  tolerance?: number;
  unit?: string;
  explanation: string;
  lessonIds: string[];
  objectiveIds: string[];
  sourceIds: string[];
}

export interface MockExam {
  id: string;
  version: string;
  title: string;
  description: string;
  minutes: number;
  questions: MockQuestion[];
}

export type MockAnswer = number | string | number[];
export interface MockAttempt {
  id: string;
  examId: string;
  version: string;
  mode: 'timed' | 'untimed';
  startedAt: number;
  submittedAt?: number;
  abandonedAt?: number;
  answers: Record<string, MockAnswer>;
  flagged: string[];
  current: number;
}

export const MOCK_PASS_FRACTION = 0.68;
export const mockMaxPoints = (q: MockQuestion): number => q.section === 'kb' ? 1 : 2;
const record = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const indices = (x: unknown, length: number): x is number[] => Array.isArray(x)
  && x.every(i => Number.isInteger(i) && i >= 0 && i < length)
  && new Set(x).size === x.length;

/** CDFD scoring document, September 2026: product rule for multiple select, quotient rule
 * for ordering, proportional dropdowns. Authored all-or-nothing items opt in explicitly.
 * Fractions remain unrounded until display; the pass decision uses the unrounded total. */
export function gradeMockQuestion(q: MockQuestion, submitted: unknown): { points: number; max: number; complete: boolean; correct: boolean } {
  const max = mockMaxPoints(q);
  let fraction = 0, complete = false;
  if (q.kind === 'number') {
    const number = parsePracticeNumber(submitted);
    complete = number !== null;
    if (number !== null && typeof q.answer === 'number') {
      const noise = Number.EPSILON * Math.max(1, Math.abs(number), Math.abs(q.answer)) * 4;
      fraction = Math.abs(number - q.answer) <= (q.tolerance ?? 0) + noise ? 1 : 0;
    }
  } else if (q.kind === 'single') {
    complete = Number.isInteger(submitted) && Number(submitted) >= 0 && Number(submitted) < (q.options?.length ?? 0);
    fraction = complete && submitted === q.answer ? 1 : 0;
  } else if (q.kind === 'multi' && q.options && indices(q.answer, q.options.length) && q.answer.length) {
    if (indices(submitted, q.options.length)) {
      complete = submitted.length > 0;
      const n = q.options.length, k = q.answer.length;
      const correct = new Set(q.answer);
      const good = submitted.filter(i => correct.has(i)).length, wrong = submitted.length - good;
      const all = good === k && wrong === 0;
      if (q.scoring === 'all') fraction = all ? 1 : 0;
      else if (n > k) fraction = good / k * (1 - wrong / (n - k) * (0.5 + (n - k) / n * 0.5));
      else fraction = good / k;
    }
  } else if (q.kind === 'dropdown' && q.parts?.length && Array.isArray(q.answer)) {
    if (Array.isArray(submitted) && submitted.length === q.parts.length
      && submitted.every((v, i) => Number.isInteger(v) && v >= -1 && v < q.parts![i].options.length)) {
      complete = submitted.every(v => v >= 0);
      const keys = q.answer;
      const good = submitted.filter((v, i) => v >= 0 && v === keys[i]).length;
      fraction = q.scoring === 'all' ? (good === q.parts.length ? 1 : 0) : good / q.parts.length;
    }
  } else if (q.kind === 'order' && q.options && indices(q.answer, q.options.length)
    && q.answer.length === q.options.length && q.options.length > 1) {
    if (indices(submitted, q.options.length) && submitted.length === q.options.length) {
      complete = true;
      const positions = new Map(submitted.map((value, i) => [value, i]));
      let good = 0;
      for (let i = 0; i < q.answer.length; i++) for (let j = i + 1; j < q.answer.length; j++) {
        if (positions.get(q.answer[i])! < positions.get(q.answer[j])!) good++;
      }
      const n = q.answer.length, pairs = n * (n - 1) / 2;
      fraction = q.scoring === 'all' ? (good === pairs ? 1 : 0) : good / (n * (n - 1) - good);
    }
  }
  const points = Math.max(0, Math.min(1, fraction)) * max;
  return { points, max, complete, correct: Math.abs(points - max) < 1e-10 };
}

export function mockDeadline(exam: MockExam, attempt: MockAttempt): number | null {
  return attempt.mode === 'timed' ? attempt.startedAt + exam.minutes * 60_000 : null;
}

export function mockExpired(exam: MockExam, attempt: MockAttempt, now = Date.now()): boolean {
  const deadline = mockDeadline(exam, attempt);
  return deadline !== null && now >= deadline;
}

export function newMockAttempt(exam: MockExam, mode: MockAttempt['mode'], id: string, now = Date.now()): MockAttempt {
  return { id, examId: exam.id, version: exam.version, mode, startedAt: now, answers: {}, flagged: [], current: 0 };
}

/** Validate saved shape without trusting saved scores. Old versions stay in the underlying
 * progress document but cannot be resumed or graded against changed question keys. */
export function readMockAttempts(raw: unknown, exams: readonly MockExam[], now = Date.now()): MockAttempt[] {
  if (!record(raw)) return [];
  const results: MockAttempt[] = [];
  for (const [id, value] of Object.entries(raw)) {
    if (!record(value) || value.id !== id || !id || typeof value.examId !== 'string'
      || (value.mode !== 'timed' && value.mode !== 'untimed') || typeof value.startedAt !== 'number'
      || !Number.isFinite(value.startedAt) || value.startedAt < 0 || value.startedAt > now
      || !record(value.answers)) continue;
    const exam = exams.find(e => e.id === value.examId && e.version === value.version);
    if (!exam) continue;
    const validEnd = (v: unknown) => v === undefined || (typeof v === 'number' && Number.isFinite(v) && v >= Number(value.startedAt) && v <= now);
    if (!validEnd(value.submittedAt) || !validEnd(value.abandonedAt) || (value.submittedAt !== undefined && value.abandonedAt !== undefined)) continue;
    const answers: Record<string, MockAnswer> = {};
    for (const q of exam.questions) {
      const a = value.answers[q.id];
      if ((typeof a === 'string' && a.length <= 64) || (typeof a === 'number' && Number.isFinite(a))
        || (Array.isArray(a) && a.length <= 32 && a.every(i => Number.isInteger(i) && i >= -1 && i <= 100))) answers[q.id] = a as MockAnswer;
    }
    const ids = new Set(exam.questions.map(q => q.id));
    const flagged = Array.isArray(value.flagged) ? [...new Set(value.flagged.filter((x): x is string => typeof x === 'string' && ids.has(x)))] : [];
    const current = typeof value.current === 'number' && Number.isInteger(value.current)
      ? Math.max(0, Math.min(exam.questions.length - 1, value.current)) : 0;
    results.push({ id, examId: exam.id, version: exam.version, mode: value.mode, startedAt: value.startedAt,
      ...(value.submittedAt === undefined ? {} : { submittedAt: value.submittedAt as number }),
      ...(value.abandonedAt === undefined ? {} : { abandonedAt: value.abandonedAt as number }),
      answers, flagged, current });
  }
  return results.sort((a, b) => b.startedAt - a.startedAt || a.id.localeCompare(b.id));
}

export function mockResult(exam: MockExam, attempt: MockAttempt) {
  const questions = exam.questions.map(question => ({ question, ...gradeMockQuestion(question, attempt.answers[question.id]) }));
  const points = questions.reduce((n, q) => n + q.points, 0), max = questions.reduce((n, q) => n + q.max, 0);
  const sections = (['kb', 'pg', 'vc'] as const).map(section => ({
    section, points: questions.filter(q => q.question.section === section).reduce((n, q) => n + q.points, 0),
    max: questions.filter(q => q.question.section === section).reduce((n, q) => n + q.max, 0),
  }));
  return { questions, points, max, sections, threshold: max * MOCK_PASS_FRACTION,
    passed: max > 0 && points + 1e-10 >= max * MOCK_PASS_FRACTION,
    complete: questions.filter(q => q.complete).length,
    repairLessonIds: [...new Set(questions.filter(q => !q.correct).flatMap(q => q.question.lessonIds))] };
}

export function mockAnswerText(q: MockQuestion, answer: unknown): string {
  if (q.kind === 'number') {
    const n = parsePracticeNumber(answer);
    return n === null ? 'Geen geldig getal' : n.toLocaleString('nl-NL', { maximumFractionDigits: 8 }) + (q.unit ? ' ' + q.unit : '');
  }
  if (q.kind === 'single') return typeof answer === 'number' ? q.options?.[answer] ?? 'Niet beantwoord' : 'Niet beantwoord';
  if (!Array.isArray(answer) || !answer.length) return 'Niet beantwoord';
  if (q.kind === 'dropdown') return (q.parts ?? []).map((p, i) => p.label + ': ' + (p.options[answer[i]] ?? 'niet ingevuld')).join(' · ');
  return answer.map(i => q.options?.[i] ?? 'niet ingevuld').join(q.kind === 'order' ? ' → ' : ' · ');
}
