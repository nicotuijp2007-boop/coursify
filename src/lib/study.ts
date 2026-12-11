/** Authored practice and modest, explainable review scheduling. These are learning signals,
 * not official examination scores or a prediction of passing. */
export interface PracticeQuestion {
  id: string;
  lessonId: string;
  conceptId: string;
  objectiveIds: string[];
  familyId: string;
  kind: 'single' | 'multi' | 'number';
  role: 'lesson' | 'review';
  prompt: string;
  options?: string[];
  answer: number | number[];
  tolerance?: number;
  unit?: string;
  explanation: string;
  hint?: string;
  sourceIds: string[];
}

export interface PracticeAttempt {
  id: string;
  questionId: string;
  conceptId: string;
  familyId: string;
  at: string;
  correct: boolean;
  assisted: boolean;
  mode: 'lesson' | 'review';
  answer: string | number | number[];
}

export interface PracticeGrade { valid: boolean; correct: boolean; error?: string }
export const STUDY_DAY = 24 * 60 * 60 * 1000;
const REVIEW_DAYS = [1, 3, 7, 14, 30];
const REPAIR_DELAY = 10 * 60 * 1000;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/** Strict Dutch notation, also accepting an ungrouped decimal point.
 * A dot followed by exactly three digits is a Dutch thousands separator (1.250 = 1250).
 * Use a decimal comma for an unambiguous three-decimal answer (1,250 = 1.25).
 * Units belong beside the input: currency signs, percentages, exponents and expressions are rejected. */
export function parsePracticeNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER ? value : null;
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!text || text.length > 64) return null;
  let normalized: string;
  if (/^[+-]?\d+$/.test(text)) normalized = text;
  else if (/^[+-]?\d+,\d+$/.test(text)) normalized = text.replace(',', '.');
  else if (/^[+-]?[1-9]\d{0,2}(?:\.\d{3})+(?:,\d+)?$/.test(text)) normalized = text.replace(/\./g, '').replace(',', '.');
  else if (/^[+-]?\d+\.\d+$/.test(text)) normalized = text;
  else return null;
  const number = Number(normalized);
  return Number.isFinite(number) && Math.abs(number) <= Number.MAX_SAFE_INTEGER ? number : null;
}

/** Practice multiple select deliberately uses all-or-nothing checking; it is not the Wft exam's
 * partial-credit implementation. Invalid/blank input never creates an unsuccessful attempt. */
export function gradePracticeAnswer(question: PracticeQuestion, answer: unknown): PracticeGrade {
  const invalid = (error: string): PracticeGrade => ({ valid: false, correct: false, error });
  if (question.kind === 'number') {
    if (typeof question.answer !== 'number' || parsePracticeNumber(question.answer) === null
      || (question.tolerance !== undefined && (!Number.isFinite(question.tolerance) || question.tolerance < 0))) {
      return invalid('Deze vraag kan nog niet worden nagekeken.');
    }
    const number = parsePracticeNumber(answer);
    if (number === null) return invalid('Vul een geldig getal in, bijvoorbeeld 1250,50. Laat het euroteken of procentteken weg.');
    // Floating point representation alone must not reject an answer exactly on the tolerance boundary.
    const roundingNoise = Number.EPSILON * Math.max(1, Math.abs(number), Math.abs(question.answer)) * 4;
    return { valid: true, correct: Math.abs(number - question.answer) <= (question.tolerance ?? 0) + roundingNoise };
  }
  const options = question.options;
  const index = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0 && !!options && x < options.length;
  if (!options?.length) return invalid('Deze vraag kan nog niet worden nagekeken.');
  if (question.kind === 'single') {
    if (!index(question.answer)) return invalid('Deze vraag kan nog niet worden nagekeken.');
    if (!index(answer)) return invalid('Kies eerst één antwoord.');
    return { valid: true, correct: answer === question.answer };
  }
  if (question.kind !== 'multi') return invalid('Deze vraag kan nog niet worden nagekeken.');
  if (!Array.isArray(question.answer) || !question.answer.length || !question.answer.every(index)
    || new Set(question.answer).size !== question.answer.length) return invalid('Deze vraag kan nog niet worden nagekeken.');
  if (!Array.isArray(answer) || !answer.length || !answer.every(index) || new Set(answer).size !== answer.length) {
    return invalid('Selecteer de antwoorden die volgens jou juist zijn.');
  }
  const selected = new Set(answer);
  return { valid: true, correct: selected.size === question.answer.length && question.answer.every(x => selected.has(x)) };
}

/** Treat saved JSON as untrusted shape, including records from older app versions. Ignore deleted
 * questions, invalid dates, future events, inconsistent question identities and impossible grades. */
export function readPracticeAttempts(raw: unknown, questions: readonly PracticeQuestion[], now = Date.now()): PracticeAttempt[] {
  if (!Number.isFinite(now)) return [];
  const values = Array.isArray(raw) ? raw : isRecord(raw) ? Object.values(raw) : [];
  const byId = new Map(questions.map(q => [q.id, q]));
  const seen = new Set<string>();
  const attempts: PracticeAttempt[] = [];
  for (const value of values) {
    if (!isRecord(value) || typeof value.id !== 'string' || !value.id || seen.has(value.id)
      || typeof value.questionId !== 'string' || typeof value.at !== 'string'
      || typeof value.correct !== 'boolean' || typeof value.assisted !== 'boolean'
      || (value.mode !== 'lesson' && value.mode !== 'review')) continue;
    const question = byId.get(value.questionId), at = Date.parse(value.at);
    if (!question || !Number.isFinite(at) || at > now || at < 0
      || value.conceptId !== question.conceptId || value.familyId !== question.familyId) continue;
    const grade = gradePracticeAnswer(question, value.answer);
    if (!grade.valid || grade.correct !== value.correct) continue;
    seen.add(value.id);
    attempts.push({
      id: value.id, questionId: question.id, conceptId: question.conceptId, familyId: question.familyId,
      at: value.at, correct: value.correct, assisted: value.assisted, mode: value.mode,
      answer: value.answer as PracticeAttempt['answer'],
    });
  }
  return attempts.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

export interface StudyOptions {
  now?: number;
  /** Reading makes a first check available; reading never marks a concept as practised or retained. */
  completedLessonIds?: ReadonlySet<string> | readonly string[];
}

export interface ConceptEvidence {
  conceptId: string;
  lessonId: string;
  lessonIds: string[];
  objectiveIds: string[];
  status: 'unseen' | 'practised' | 'retained';
  eligible: boolean;
  attempts: number;
  /** Distinct independently correct families since the latest error/assistance. */
  independentCorrect: number;
  latestAt: number | null;
  dueAt: number | null;
  due: boolean;
  question: PracticeQuestion | null;
  reason: 'first-review' | 'repair' | 'scheduled';
}

/** Prefer a genuinely unseen review family, then an unseen item, then the least recently attempted
 * review item. No lesson item is silently promoted into an unseen review item. */
function nextReview(questions: PracticeQuestion[], attempts: PracticeAttempt[]): PracticeQuestion | null {
  const reviews = questions.filter(q => q.role === 'review');
  const usedFamilies = new Set(attempts.map(a => a.familyId));
  const last = new Map<string, number>();
  for (const a of attempts) last.set(a.questionId, Date.parse(a.at));
  return [...reviews].sort((a, b) => Number(usedFamilies.has(a.familyId)) - Number(usedFamilies.has(b.familyId))
    || Number(last.has(a.id)) - Number(last.has(b.id))
    || (last.get(a.id) ?? 0) - (last.get(b.id) ?? 0))[0] ?? null;
}

const amsterdamDay = (time: number) => new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(time);

/** Two different families on different days, with at least 24 hours between them, are the pilot's
 * transparent retention heuristic. It is not a validated mastery or examination-readiness score. */
function retained(answers: PracticeAttempt[], now: number): boolean {
  const recent = answers.filter(a => now - Date.parse(a.at) <= 30 * STUDY_DAY);
  for (let i = 0; i < recent.length; i++) {
    for (let j = i + 1; j < recent.length; j++) {
      const earlier = Date.parse(recent[i].at), later = Date.parse(recent[j].at);
      if (recent[i].familyId !== recent[j].familyId && later - earlier >= STUDY_DAY
        && amsterdamDay(earlier) !== amsterdamDay(later)) return true;
    }
  }
  return false;
}

export function studyConcepts(questions: readonly PracticeQuestion[], rawAttempts: unknown, options: StudyOptions = {}): ConceptEvidence[] {
  const now = options.now ?? Date.now();
  const completed = new Set(options.completedLessonIds ?? []);
  const attempts = readPracticeAttempts(rawAttempts, questions, now);
  const groups = new Map<string, PracticeQuestion[]>();
  for (const q of questions) groups.set(q.conceptId, [...(groups.get(q.conceptId) ?? []), q]);

  return [...groups].map(([conceptId, group]) => {
    const history = attempts.filter(a => a.conceptId === conceptId);
    const latest = history.at(-1), latestAt = latest ? Date.parse(latest.at) : null;
    const lessonIds = [...new Set(group.map(q => q.lessonId))];
    const eligible = history.length > 0 || lessonIds.some(id => completed.has(id));
    const question = nextReview(group, history);
    // A recent mistake or assisted result needs new independent evidence. Historic successes are
    // not used to cover up a more recent difficulty.
    let setback = -1;
    history.forEach((a, i) => { if (!a.correct || a.assisted) setback = i; });
    const independent = history.slice(setback + 1).filter(a => a.correct && !a.assisted);
    const independentCorrect = new Set(independent.map(a => a.familyId)).size;
    const spaced: PracticeAttempt[] = [];
    for (const a of independent) {
      if (!spaced.length || Date.parse(a.at) - Date.parse(spaced[spaced.length - 1].at) >= STUDY_DAY) spaced.push(a);
    }

    let dueAt: number | null = null;
    let reason: ConceptEvidence['reason'] = 'first-review';
    if (eligible && question) {
      if (!latest) dueAt = now;
      else if (!latest.correct) { dueAt = latestAt! + REPAIR_DELAY; reason = 'repair'; }
      // A correct assisted attempt needs distance before a fresh independent check. Reoffering it
      // every ten minutes would keep it trapped inside the 24-hour assistance window.
      else if (latest.assisted) { dueAt = latestAt! + STUDY_DAY; reason = 'repair'; }
      else {
        const anchor = spaced.at(-1) ?? latest;
        dueAt = Date.parse(anchor.at) + REVIEW_DAYS[Math.min(Math.max(0, spaced.length - 1), REVIEW_DAYS.length - 1)] * STUDY_DAY;
        reason = 'scheduled';
      }
    }
    return {
      conceptId, lessonId: lessonIds[0], lessonIds, objectiveIds: [...new Set(group.flatMap(q => q.objectiveIds))],
      status: retained(independent, now) ? 'retained' : history.length ? 'practised' : 'unseen',
      eligible, attempts: history.length, independentCorrect, latestAt, dueAt,
      due: dueAt !== null && dueAt <= now, question, reason,
    };
  });
}

export interface ReviewItem { question: PracticeQuestion; concept: ConceptEvidence; dueAt: number; reason: ConceptEvidence['reason'] }

/** One due item per eligible concept. Consumers should snapshot a session rather than replacing
 * the active card when the just-saved answer changes this queue. */
export function reviewQueue(questions: readonly PracticeQuestion[], rawAttempts: unknown, options: StudyOptions = {}): ReviewItem[] {
  return studyConcepts(questions, rawAttempts, options)
    .filter((c): c is ConceptEvidence & { question: PracticeQuestion; dueAt: number } => c.due && c.question !== null && c.dueAt !== null)
    .sort((a, b) => a.dueAt - b.dueAt || a.conceptId.localeCompare(b.conceptId))
    .map(concept => ({ question: concept.question, concept, dueAt: concept.dueAt, reason: concept.reason }));
}

/** Feedback/hints seen within 24 hours make a retry assisted, including after reload/navigation. */
export function recentlyAssisted(question: PracticeQuestion, rawAttempts: unknown, questions: readonly PracticeQuestion[], now = Date.now(), hintAt?: unknown): boolean {
  const hint = typeof hintAt === 'string' ? Date.parse(hintAt) : NaN;
  if (Number.isFinite(hint) && hint <= now && now - hint < STUDY_DAY) return true;
  return readPracticeAttempts(rawAttempts, questions, now).some(a => a.conceptId === question.conceptId
    && a.familyId === question.familyId && now - Date.parse(a.at) < STUDY_DAY);
}
