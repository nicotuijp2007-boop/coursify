# Wft Basis: first usable release

## What is available

Open the course catalogue, then **Wft Basis — Van klantvraag naar vakkennis**, or use
`/?course=wft-basis#home` directly after sign-in. This release adds two complete course modules with
ten Dutch lessons. It covers the first part of the planned programme; it is not the whole Wft syllabus.
The remaining ten modules are listed as planned and do not masquerade as available lesson links.

The design reuses Coursify's typefaces, petrol palette, lesson structure, interactive blocks,
checkpoints and account navigation. The Wft home page adds a client-case introduction, the next
lesson, a review queue, evidence summaries, a source page and the full roadmap. A sixty-minute
daily routine is a planning aid, not a promise of an exam date or a required daily quota.

The detailed objective inventory and partial-coverage notes are in [COVERAGE.md](COVERAGE.md).
Official references and the examination version are documented in [SOURCES.md](SOURCES.md).
The source syllabus itself is not included in this public repository.

## Learning and assessment behaviour

Lessons contain explanation, worked examples, common mistakes, manual reflection, recap and sources.
Scored practice uses authored single-choice, multiple-selection and numeric questions. Feedback
explains the reasoning and points back to the source. Numeric inputs accept Dutch decimal commas
and thousands grouping; blank or invalid input produces guidance without recording a failed attempt.
Multiple selection uses an exact-set check for practice, which is not the official exam's partial-credit rule.

Reading, activity completion and evidence of recall are separate:

- **Lessen gelezen:** an explicit learner check mark after reading.
- **Zelfstandig goed:** independently correct question families since the latest mistake or assisted result.
- **Later onthouden:** independent correct answers in different families, at least twenty-four hours apart
  on different Amsterdam calendar days, with both pieces of evidence in the last thirty days.

The last measure is a simple, explainable learning heuristic. It is not a validated mastery score or
an exam-readiness prediction. A subsequent mistake or assisted answer removes retained status until
the learner produces fresh independent evidence. Manual reflections and checkpoint results do not
silently become recall evidence. A module-completion tick requires its lessons to be read and both
checkpoint parts to be completed; the checkpoint quiz's 70% practice guideline is separate from the
official examination pass mark.

Review only includes topics the learner has read or attempted. It prefers unused review families and
then the least recently attempted review item. The first independent successful attempt schedules
review after one day; further spaced successes use intervals of 3, 7, 14 and 30 days. An incorrect
attempt schedules a repair after ten minutes, while a correct assisted answer schedules an independent
recheck after a day. Hints and recently exposed answers stay marked as assisted across navigation and
reload. A review session snapshots up to eight due questions so that saving an answer does not replace
the current question before the learner has read its feedback. The learner explicitly advances.

## Code and saved progress

| Path | Responsibility |
| --- | --- |
| `public/courses/wft-basis/course.json` | Original course content, questions, sources, examination profile and roadmap |
| `public/courses/index.json` | General-course catalogue entry and honest release scope |
| `src/lib/study.ts` | Deterministic grading, number parsing, validated attempts and review scheduling |
| `src/components/Practice.tsx` | Accessible Dutch input, feedback, hints and attempt persistence |
| `src/pages/Study.tsx` | Wft dashboard, review, roadmap, sources and exam information |
| `src/lib/language.ts` | Small English/Dutch helper for shared learning components |
| `src/styles/study.css` | Responsive additions using the existing Coursify theme |

`Progress.practice` is an additive map of attempts within the existing per-account, per-course JSON
document. Every attempt includes the question, concept and family identifiers, date, submitted answer,
result, assistance flag and lesson/review mode. The normalizer initializes this map for older records
and preserves older and unknown fields. The existing saver handles local caching, account writes,
retries and visible save failures. No SQL schema, authentication rule or exam database is changed.

Practice answer keys are intentionally public, like teaching exercises. They must not be used as the
protected pool of a future mock exam. Pilot `#exam` and `#certificate` routes show the exam-information
page. They do not start an exam, issue a certificate or report readiness. SQL retains its existing routes,
grading, exam and certificate flow.

## Run and verify

Use the repository's normal Node/npm setup:

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run preview -- --host 127.0.0.1
```

With the preview running, use a second terminal:

```bash
npm run test:wft-ui
npm run test:ui
```

Install Playwright's Chromium once with `npx playwright install chromium`, or set `CHROMIUM_PATH` to an
existing Chromium executable on your machine. The Wft script also accepts a base URL as its first argument for a local development server.
Both browser scripts intercept Supabase requests with the existing fake test account and in-memory
table; they do not write to real learner accounts. Screenshots and logs go to ignored `test-results/`.

Study unit tests cover locale parsing, invalid inputs, answer keys, saved-data validation, assistance,
spaced recall, setbacks and scheduling. Content integrity tests check lesson and kit references, valid
question keys, sources, distinct review families, roadmap reachability, completion boundaries and
progress compatibility. Browser checks cover the actual mounted learning flow and persisted results.

## Continuing the course

1. Use the coverage inventory to select the next syllabus objectives. Retain their full identifiers and
   mark partial objectives honestly until their remaining content and practice are added.
2. Write the next module with original cases, explicit misconceptions, worked examples, lesson questions
   and materially different later review questions. A family identifier groups items that expose the
   same solution; a different name alone must not make a near-duplicate count as fresh evidence.
3. Check dated legal amounts and rules against the official examination reference date, then record the
   source and verification date. Review the content again for a new examination period.
4. Add the available module to `modules`, change its roadmap entry from planned to available, and update
   the catalogue's available-module count. Keep objectives, question sources and coverage notes in sync.
5. Run content tests and the Wft browser checks. Inspect the new lesson on desktop and a narrow screen.
6. Add full mock exams only after the remaining content and question bank are ready. Implement the Wft
   weighting, permitted partial credit, timing and reference version explicitly rather than reusing the
   current equally weighted SQL examination logic.

This course is hand-authored in `course.json`. The generic course builder does not yet round-trip its
study metadata, review families or source mappings. Do not overwrite this course with the generic
builder until those fields are supported. No model-service subscription is needed to study it.
