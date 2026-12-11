# Wft Basis question-quality revision

## Why this revision was necessary

The learner reported that incorrect options were implausible and that choosing the longest answer
often revealed the key. The complaint was confirmed against production commit
`201008c8abcbe32366a615995261a22a4d2f2fd5`: selecting the longest option by character count
scored **74.2%** on the 224 single-answer lesson/review questions, compared with **27.4%**
expected from uniform guessing. Module checkpoints scored **72.4%** with the same shortcut;
the 22 interactive dilemmas scored **95.5%**. Earlier structural and browser tests did not
measure this editorial defect.

The revision changes **519 question/activity objects**:
329 lesson/review questions, 88 checkpoint items,
42 supplementary activities and 60 exam items.
All 338 choice-based practice questions, 103 checkpoints, 88 supplementary activities and
both 42-question practice exams were reviewed. Numerical practice answers were preserved and
remain covered by the existing independent calculation checks.
The explanation and example in lesson 07.4 were also clarified to match the corrected WGA item.

## Editorial standard

Each alternative should respond to the same question at a comparable level of detail. A wrong
alternative should represent a recognisable misunderstanding, incomplete investigation, mistaken
legal role or incorrect sequence of otherwise credible actions. It should not be obviously wrong
only because it is unrelated, recklessly negligent or phrased with an unnecessary absolute.

Shared qualifications belong in the question where possible. Explanations identify the decisive
distinction after the answer. Concision must not create the opposite shortcut of a systematically
short correct option. The second editorial pass checked both extremes, in characters and words.
Options were not padded to a fixed length, and no display truncation or random wording was introduced.

These principles follow the general item-construction guidance in the
[NBME Item-Writing Guide, 2020, chapters 2–4](https://cmsru.rowan.edu/documents/education-documents/assessment-forms-documents/faculty-and-staff/nbme-item-writing-guide-2020.pdf):
use homogeneous alternatives, remove conspicuous differences in detail and wording, and examine
how distractors actually perform. NBME is used here for assessment-writing method, not financial
law or CDFD certification. Financial source and objective mappings remain in the course and
[source register](SOURCES.md).

### Example: an intake conversation

Rosa wants to cancel insurance because she needs money and is moving. Her policies, future home
and the duration of the shortfall are not yet known. The revised opening-question alternatives are:

1. Welke polissen wilt u opzeggen en op welke datum moet dat ingaan?
2. Welke maandpremie past bij u en welke dekking wilt u daarvoor behouden?
3. Wat verandert er door de verhuizing en wat wilt u financieel bereiken?
4. Welke verzekeraar wilt u benaderen om na de verhuizing goedkoper verzekerd te zijn?

All four could occur in a real conversation. The third is best at this stage because it establishes
the change and underlying need. The others commit too early to cancellation, a target premium or
a new provider. The explanation teaches that sequencing distinction instead of relying on an
obviously careless response as the distractor.

Other revisions distinguish identity from signing authority, a mortgage security from an agreed
credit facility, a policy notification from acceptance, income-tax deductions from tax credits,
market value from rebuilding cost, and a refund from resolution of a broader service complaint.
One WGA item now explicitly states UWV's non-durability finding: a possible recovery by itself
does not settle the legal durability test.

A separate editorial review of twelve legal, tax and conduct items found a scope ambiguity in
`m09-l6-r2`: a fact relevant after distribution of an estate could also be defended under the broad
original stem. The revised question explicitly concerns a still-unsettled, undistributed estate
and later beneficial acceptance. This follows the distinction between paragraphs 1 and 2 of
[article 4:194a BW as introduced in Staatsblad 2016, 226](https://zoek.officielebekendmakingen.nl/stb-2016-226.html).
The same review replaced an implausible tax workaround in `m10-l9-r1` with a misconception about
whether the fiscal child treatment covers gifts, inheritances or both.

A separate review of sixteen difficult exam items also tightened two alternatives: `mock-b-15`
now specifies employees joining **after the employer's transition**, following the
[official transition platform's explanation of grandfathering](https://www.werkenaanonspensioen.nl/onderwerpen/e/eerbiedigende-werking-en-compensatie-vz-kant/eerbiedigende-werking-wat-houdt-het-in).
`mock-b-42` explicitly confuses a private divorce agreement with lender consent, rather than
accidentally marking a legitimate request to the lender as wrong. The remaining fourteen items
in that targeted review had no identified blocking ambiguity.

## Reproducible surface-cue audit

| Group | Items / parts | Uniform chance | Longest characters: before | Longest characters: after | Shortest characters: after | Longest words: after | Shortest words: after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Lesson / review, one answer | 224 | 27.4% | 74.2% | 28.1% | 20.0% | 22.2% | 23.0% |
| Lesson / review, multiple answers | 114 | 18.1% | 27.2% | 19.3% | 13.6% | 17.1% | 14.8% |
| Module checkpoints | 103 | 29.4% | 72.4% | 31.1% | 26.4% | 25.6% | 29.9% |
| Interactive dilemmas | 22 | 33.3% | 95.5% | 31.8% | 27.3% | 18.2% | 27.3% |
| Practice exams, one answer | 41 | 28.3% | 70.7% | 23.2% | 25.6% | 22.4% | 24.4% |
| Practice exams, dropdown parts | 34 | 33.3% | 50.5% | 28.4% | 37.3% | 29.4% | 32.4% |
| Practice exams, multiple answers | 10 | 13.3% | 50.0% | 10.0% | 13.3% | 1.7% | 13.3% |

Character counts strip HTML and normalise whitespace; word counts use Unicode letters and numbers.
Where several alternatives tie at the selected boundary, the report uses their uniform selection
probability. A multi-answer heuristic selects the required number of longest or shortest alternatives
and is correct only when it selects exactly the keyed set. Its chance comparison is `1 / C(n, k)`.
This is not the exam's partial-credit scoring rule. Dropdown parts are measured separately;
ordering tasks and free numeric answers do not have distractors of this kind.

The maintenance gate flags a group of at least 20 items when a length-only heuristic exceeds its
uniform guessing baseline by more than **10 percentage points**. This is a conservative project
review trigger, not a published psychometric validity threshold. Smaller groups are reported without
a binary gate. Per-item length ratios and answer positions, grouped by the number of options, are
included in the machine-readable output for further review. A length outlier is not automatically
a bad item; real technical terms and numerical answers can naturally differ in length.

Run the check:

```bash
npm run test:wft-question-quality
node scripts/audit-wft-questions.mjs --json
```

The audit itself is checked for tied alternatives, exact-set multiple selection, Unicode text and
both directions of a length cue. Existing content tests additionally check unique IDs, answer keys,
objective/source links, question counts and calculation results.

## Item review records

- [Modules 01–04](question-quality/m01-m04-review.md)
- [Modules 05–08](question-quality/m05-m08-review.md)
- [Modules 09–12](question-quality/m09-m12-review.md)
- [Both practice exams](question-quality/mocks-review.md)
- [Changed IDs and rationales](question-quality/changes.json)
- [Before measurements](question-quality/audit-before.json)
- [After measurements](question-quality/audit-after.json)

The records distinguish rewrites from retained items. They are editorial records, not independent
learner validation. Some calculations and classification tasks already had sound alternatives and
were retained instead of being changed merely for appearance.

## Release validation

The production build passed TypeScript checks and the content/correctness suite (196 tests passed,
one optional SQL exhaustive test skipped). After the final scope corrections, the fourteen content
integrity tests were rerun. Browser checks passed **50/50** for the course and **37/37** for practice
exams, including all 88 lessons, 352 mounted blocks and 390-pixel layouts. These checks used fake
account/backend responses. The existing bundle-size warning remains unchanged.

[Validation record and exact course checksum](question-quality/validation.json). The individual
editor logs describe their own patch preparation before integration; the durable integrated changes
are recorded in Git history and the changed-ID register.

## Saved progress and versions

The revision preserves practice and checkpoint IDs, answer indices, option counts and the meaning
of the keyed answer. Objective links, source links, question families and numeric keys remain intact.
This is an editorial correction of existing learning targets, so lesson and recall progress is not
reset. Historical practice performance should not be read as proof of performance on an unseen exam.

Both practice exams move from `2026-01-v1` to **`2026-01-v2`**. Their existing version mechanism prevents
resuming or rescoring an older attempt against revised wording. Old attempt records remain stored;
the current exam screen reads only compatible versions. No account data, database schema or
authentication settings are changed by this content release.

## Limits and ongoing maintenance

These measurements demonstrate removal of the identified length shortcut at the collection level.
They do not establish CDFD-equivalent difficulty, a predicted pass rate or empirical distractor
quality. No real learner cohort was used and no learner account data was inspected. The course
continues to identify its mock exams as original self-study material.

Future editorial reviews should examine why an alternative is plausible and whether a second answer
could be defended from the stated facts. If anonymised, appropriately authorised response evidence
later becomes available, review alternatives that nobody selects and items where stronger learners
systematically prefer another answer. Do not make questions obscure simply to lower scores.
