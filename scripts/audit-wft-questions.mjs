import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// This detects surface clues, not whether a distractor is educationally sound.
export const plainText = (value) => String(value).replace(/<[^>]*>/g, ' ')
  .replace(/&(?:nbsp|amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi, ' ')
  .replace(/\s+/gu, ' ').trim();
export const optionLength = (text, unit) => unit === 'words'
  ? (plainText(text).match(/[\p{L}\p{N}]+(?:[’'.,%-][\p{L}\p{N}]+)*/gu) ?? []).length
  : [...plainText(text)].length;

export function choose(n, k) {
  if (k < 0 || k > n) return 0;
  let value = 1;
  for (let i = 1; i <= Math.min(k, n - k); i++) value = value * (n - i + 1) / i;
  return Math.round(value);
}

// Pick k extreme-length options, choosing uniformly at a tied boundary.
// Return the probability of exactly the keyed set, not partial credit.
export function lengthSelectionProbability(lengths, answer, direction) {
  const keys = new Set(Array.isArray(answer) ? answer : [answer]);
  const k = keys.size;
  if (!k || k > lengths.length || [...keys].some(i => !Number.isInteger(i) || i < 0 || i >= lengths.length)) {
    throw new Error('Invalid choice answer key');
  }
  const sorted = [...lengths].sort((a, b) => direction === 'longest' ? b - a : a - b);
  const boundary = sorted[k - 1];
  const strict = lengths.flatMap((length, i) => (direction === 'longest' ? length > boundary : length < boundary) ? [i] : []);
  const tied = lengths.flatMap((length, i) => length === boundary ? [i] : []);
  if (strict.some(i => !keys.has(i))) return 0;
  if ([...keys].some(i => !strict.includes(i) && !tied.includes(i))) return 0;
  return 1 / choose(tied.length, k - strict.length);
}

export function extractChoiceItems(course) {
  const items = [];
  const add = (group, id, options, answer, moduleId) => {
    if (!Array.isArray(options) || options.length < 2) throw new Error(`Missing choices: ${id}`);
    const keys = Array.isArray(answer) ? answer : [answer];
    if (new Set(options.map(plainText)).size !== options.length) throw new Error(`Duplicate options: ${id}`);
    if (!keys.length || keys.length >= options.length) throw new Error(`Invalid keyed set: ${id}`);
    items.push({ group, id, moduleId, options, answer: keys, chance: 1 / choose(options.length, keys.length) });
  };
  for (const q of course.practice ?? []) {
    if (q.kind === 'single' || q.kind === 'multi') add(`practice-${q.kind}`, q.id, q.options, q.answer, q.lessonId.split('-')[0]);
  }
  for (const module of course.modules ?? []) {
    for (const q of module.checkpoint?.quiz ?? []) {
      if (q.type === 'mc') add('checkpoint-single', q.id, q.options.map(o => o.text), q.options.flatMap((o, i) => o.correct ? [i] : []), module.id);
    }
  }
  for (const [id, block] of Object.entries(course.kit ?? {})) {
    if (block.type === 'dilemma') add('dilemma-single', id, block.options.map(o => o.text), block.options.flatMap((o, i) => o.verdict === 'good' ? [i] : []));
  }
  for (const exam of course.mockExams ?? []) {
    for (const q of exam.questions) {
      if (q.kind === 'single' || q.kind === 'multi') add(`exam-${q.kind}`, q.id, q.options, q.answer, exam.id);
      if (q.kind === 'dropdown') q.parts.forEach((part, i) => add('exam-dropdown', `${q.id}/part-${i + 1}`, part.options, q.answer[i], exam.id));
    }
  }
  return items;
}

export function auditCourse(course, { minGroupSize = 20, maxAdvantage = 0.10 } = {}) {
  const items = extractChoiceItems(course);
  const groups = [];
  const flags = [];
  for (const group of [...new Set(items.map(item => item.group))]) {
    const own = items.filter(item => item.group === group);
    const chance = own.reduce((sum, item) => sum + item.chance, 0) / own.length;
    const metrics = {};
    for (const unit of ['characters', 'words']) {
      for (const direction of ['longest', 'shortest']) {
        const key = `${direction}-${unit}`;
        metrics[key] = own.reduce((sum, item) => sum + lengthSelectionProbability(item.options.map(o => optionLength(o, unit)), item.answer, direction), 0) / own.length;
        if (own.length >= minGroupSize && metrics[key] > chance + maxAdvantage) {
          flags.push({ group, heuristic: key, accuracy: metrics[key], chance, advantage: metrics[key] - chance });
        }
      }
    }
    const positions = {};
    for (const item of own.filter(item => item.answer.length === 1)) {
      const byCount = positions[item.options.length] ??= Array(item.options.length).fill(0);
      byCount[item.answer[0]]++;
    }
    groups.push({ group, count: own.length, chance, ...metrics, answerPositionsByOptionCount: positions });
  }
  const lengthOutliers = items.filter(i => i.answer.length === 1).flatMap(item => {
    const lengths = item.options.map(o => optionLength(o, 'characters'));
    const correct = lengths[item.answer[0]];
    const wrong = lengths.filter((_, i) => i !== item.answer[0]);
    const ratio = correct / (wrong.reduce((sum, v) => sum + v, 0) / wrong.length);
    return ratio > 1.5 || ratio < 2 / 3 ? [{ id: item.id, group: item.group, ratio: Math.round(ratio * 100) / 100, lengths }] : [];
  });
  return { policy: { minGroupSize, maxAdvantage, ties: 'Uniform random selection at the length boundary', multi: 'Exact keyed set, no partial credit' }, groups, flags, lengthOutliers };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const file = args.find(arg => !arg.startsWith('--')) ?? path.join(root, 'public/courses/wft-basis/course.json');
  const report = auditCourse(JSON.parse(fs.readFileSync(file, 'utf8')));
  if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else {
    console.log('Group                 N    Chance  Long chars  Short chars  Long words  Short words');
    for (const group of report.groups) {
      const pct = key => `${(group[key] * 100).toFixed(1)}%`.padStart(10);
      console.log(group.group.padEnd(22) + String(group.count).padStart(4) + ['chance', 'longest-characters', 'shortest-characters', 'longest-words', 'shortest-words'].map(pct).join(''));
    }
    console.log(`\n${report.flags.length} group-level cue flags; ${report.lengthOutliers.length} item length outliers for editorial inspection.`);
    console.log('Length checks are editorial warning signals; plausible alternatives and unambiguous keys still require editorial review.');
    for (const flag of report.flags) console.log(`REVIEW ${flag.group}: ${flag.heuristic} exceeds chance by ${(flag.advantage * 100).toFixed(1)} percentage points.`);
  }
  if (args.includes('--check') && report.flags.length) process.exitCode = 1;
}
