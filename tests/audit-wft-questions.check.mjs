import assert from 'node:assert/strict';
import { lengthSelectionProbability, optionLength, auditCourse } from '../scripts/audit-wft-questions.mjs';

// A tie must not be counted as a guaranteed correct guess.
assert.equal(lengthSelectionProbability([5, 5, 3], 0, 'longest'), 0.5);
assert.equal(lengthSelectionProbability([5, 5, 5, 5], 2, 'shortest'), 0.25);
// An extreme non-keyed option makes an exact multi-answer guess wrong.
assert.equal(lengthSelectionProbability([10, 9, 8, 7], [1, 2], 'longest'), 0);
assert.equal(lengthSelectionProbability([10, 9, 9, 7], [0, 1], 'longest'), 0.5);
assert.ok(Math.abs(lengthSelectionProbability([6, 6, 6, 6], [0, 2], 'shortest') - 1 / 6) < 1e-12);
assert.equal(optionLength('<b>Één gezamenlijke rekening</b>', 'words'), 3);
// Catch the inverse cue as well as a unique, longer correct answer.
for (const options of [['goed', 'een veel langere afleider', 'nog een lange afleider'], ['een veel langer juist antwoord', 'fout', 'mis']]) {
  const practice = Array.from({ length: 20 }, (_, i) => ({ id: `m01-q${i}`, lessonId: 'm01-l1', kind: 'single', options, answer: 0 }));
  assert.ok(auditCourse({ practice }).flags.length > 0);
}
console.log('Question cue audit: tie handling, exact multi-selection, text counting and both length directions verified.');
