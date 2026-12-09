// Full authored mock-exam workflow, with no requests to real learner accounts.
// Run against the production preview after npm run build.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { install, TEST_USER } from './fake-supabase.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const base = new URL(process.argv[2] || 'http://127.0.0.1:4173/');
const shots = path.resolve(process.argv[3] || path.join(root, 'test-results/wft-mocks'));
fs.mkdirSync(shots, { recursive: true });
const course = JSON.parse(fs.readFileSync(path.join(root, 'public/courses/wft-basis/course.json'), 'utf8'));
const exams = course.mockExams;
assert.equal(exams?.length, 2, 'Two complete authored mock exams must be available.');
const exam = exams[0];
const key = `coursify:wft-basis:${TEST_USER.id}`;
const url = new URL(base); url.searchParams.set('course', 'wft-basis'); url.hash = 'mocks';
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const checks = [];
function check(name, condition, detail = '') {
  checks.push({ name, pass: !!condition, detail });
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!condition) { const e = new Error(name); e.recorded = true; throw e; }
}
const progress = page => page.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), key);
const saved = async page => Object.values((await progress(page)).mockAttempts ?? {});
const max = q => q.section === 'kb' ? 1 : 2;
const format = n => n.toLocaleString('nl-NL', { maximumFractionDigits: 3 });

async function scenario(name, run, seed = null, viewport = { width: 1360, height: 960 }) {
  const context = await browser.newContext({ viewport, locale: 'nl-NL', timezoneId: 'Europe/Amsterdam', reducedMotion: 'reduce' });
  const blocked = [], errors = [], rpcs = [], requests = [];
  await context.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.origin === base.origin) return route.continue();
    blocked.push(u.origin + u.pathname); return route.abort('blockedbyclient');
  });
  const fake = await install(context, { rows: seed ? [{ course_id: 'wft-basis', progress: seed, updated_at: new Date().toISOString() }] : [] });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => {
    const p = new URL(r.url()).pathname; requests.push(p);
    if (/\/rest\/v1\/rpc\/coursify_(exam|certificate)/.test(p)) rpcs.push(p);
  });
  try {
    await page.goto(url.href);
    await run({ page, fake });
    check(`${name}: no runtime errors`, errors.length === 0, errors.join('; '));
    check(`${name}: isolated progress, no certification RPC or SQL engine`, blocked.length === 0 && rpcs.length === 0 && !requests.some(p => p.startsWith('/pglite/')) && fake.certificates.length === 0 && fake.attempts.length === 0);
  } catch (e) {
    if (!e.recorded) { checks.push({ name, pass: false, detail: e.message }); console.error(`FAIL  ${name}: ${e.message}`); }
    await page.screenshot({ path: path.join(shots, name + '-failure.png'), fullPage: true }).catch(() => {});
  } finally { await context.close(); }
}

async function showQuestion(page, q) {
  const index = exam.questions.indexOf(q);
  await page.locator('.mock-navigation li button').nth(index).click();
  await page.getByRole('heading', { name: `Vraag ${index + 1} van 42`, exact: true }).waitFor();
}

async function fillOrder(page, q) {
  const order = q.options.map((_, i) => i);
  for (let i = 0; i < q.answer.length; i++) {
    let from = order.indexOf(q.answer[i]);
    while (from > i) {
      await page.getByRole('button', { name: `Verplaats stap ${from + 1} omhoog`, exact: true }).click();
      [order[from], order[from - 1]] = [order[from - 1], order[from]];
      from--;
    }
  }
  await page.getByRole('button', { name: /Volgorde opgeslagen|Bevestig deze volgorde/ }).click();
}

try {
  await scenario('answer-resume-feedback', async ({ page, fake }) => {
    await page.getByRole('heading', { name: 'Jouw proefexamens', exact: true }).waitFor();
    check('overview: both authored sets and original status', await page.locator('.mock-set').count() === 2 && (await page.locator('.mock-set-meta').first().textContent()).includes('63 punten'));
    await page.screenshot({ path: path.join(shots, 'overview-desktop.png'), fullPage: true });
    await page.locator('.mock-set').first().getByRole('button', { name: 'Oefen zonder klok', exact: true }).click();
    await page.getByRole('heading', { name: 'Vraag 1 van 42', exact: true }).waitFor();
    check('start: forty-two navigation entries and no answer feedback', await page.locator('.mock-navigation li').count() === 42 && await page.locator('.mock-feedback, .mock-result').count() === 0 && (await page.locator('.mock-clock').textContent()).includes('zonder klok'));

    const single = exam.questions.find(q => q.kind === 'single');
    await showQuestion(page, single);
    await page.locator('.practice-options input').nth(single.answer).check();
    await page.getByRole('button', { name: 'Markeren', exact: true }).click();
    const id = (await saved(page))[0].id;
    check('answer: single answer and flag persist immediately', (await saved(page))[0].answers[single.id] === single.answer && (await saved(page))[0].flagged.includes(single.id));

    const number = exam.questions.find(q => q.kind === 'number');
    await showQuestion(page, number);
    await page.locator('.practice-number input').fill('€ 50');
    check('number: invalid notation is not counted as complete', await page.locator('.mock-navigation li button').nth(exam.questions.indexOf(number)).getAttribute('data-done') === 'false');
    const dutch = number.answer.toLocaleString('nl-NL', { maximumFractionDigits: 8, useGrouping: true });
    await page.locator('.practice-number input').fill(dutch);

    const multi = exam.questions.find(q => q.kind === 'multi' && q.scoring !== 'all');
    const dropdown = exam.questions.find(q => q.kind === 'dropdown' && q.scoring !== 'all');
    const order = exam.questions.find(q => q.kind === 'order');
    assert(multi && dropdown && order, 'The authored set needs meaningful partial-credit and order items.');
    await showQuestion(page, multi);
    await page.locator('.practice-options input').nth(multi.answer[0]).check();
    await showQuestion(page, dropdown);
    await page.locator('.mock-dropdowns select').first().selectOption(String(dropdown.answer[0]));
    check('dropdown: one valid part is saved while the question is incomplete', await page.locator('.mock-navigation li button').nth(exam.questions.indexOf(dropdown)).getAttribute('data-done') === 'false');
    await showQuestion(page, order);
    check('order: merely viewing the initial order does not submit it', !(order.id in (await saved(page))[0].answers));
    await fillOrder(page, order);
    check('order: accessible move buttons produce the submitted permutation', JSON.stringify((await saved(page))[0].answers[order.id]) === JSON.stringify(order.answer));
    await page.screenshot({ path: path.join(shots, 'order-desktop.png'), fullPage: true });
    await page.getByRole('button', { name: 'Terug naar overzicht', exact: true }).click();
    await page.locator('.mock-set').first().getByRole('button', { name: 'Ga verder met je poging', exact: true }).click();
    await page.reload();
    await page.getByRole('heading', { name: `Vraag ${exam.questions.indexOf(order) + 1} van 42`, exact: true }).waitFor();
    const after = (await saved(page))[0];
    check('resume: id, current position, flag and all five answer types survive reload', after.id === id && after.current === exam.questions.indexOf(order) && after.flagged.includes(single.id) && Object.keys(after.answers).length === 5 && after.answers[number.id] === dutch);
    check('resume: answers remain hidden until submission', await page.locator('.mock-feedback, .mock-result').count() === 0);
    await page.getByRole('button', { name: 'Proefexamen inleveren', exact: true }).click();
    await page.getByRole('dialog').waitFor();
    check('submit: incomplete answers require a clear confirmation', (await page.getByRole('dialog').textContent()).includes('zonder volledig geldig antwoord'));
    await page.getByRole('button', { name: 'Annuleren', exact: true }).click();
    check('submit: cancelling keeps the attempt editable', (await saved(page))[0].submittedAt === undefined && await page.locator('.mock-question').count() === 1);
    await page.getByRole('button', { name: 'Proefexamen inleveren', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Inleveren', exact: true }).click();
    await page.locator('.mock-result-score').waitFor();
    const score = max(single) + max(number) + max(multi) / multi.answer.length + max(dropdown) / dropdown.parts.length + max(order);
    check('result: weighted partial credit and the 42.84-point threshold are shown', (await page.locator('.mock-result-score').textContent()).startsWith(format(score)) && (await page.locator('.mock-result').textContent()).includes('42,84') && await page.locator('.mock-section-scores .card').count() === 3);
    check('result: first-attempt status, lesson repair and read-only results', (await page.locator('.lead').textContent()).includes('Eerste poging') && await page.locator('.mock-repair-links a').count() > 0 && await page.locator('.mock-question').count() === 0);
    await page.getByLabel('Alleen vragen met gemiste punten').uncheck();
    check('feedback: all forty-two authored explanations are available after submission', await page.locator('.mock-feedback details').count() === 42);
    await page.locator('.mock-feedback details').nth(exam.questions.indexOf(multi)).locator('summary').click();
    check('feedback: exact explanation, learner answer and source links', (await page.locator('.mock-feedback details').nth(exam.questions.indexOf(multi)).textContent()).includes(multi.explanation) && await page.locator('.mock-feedback details').nth(exam.questions.indexOf(multi)).locator('a[target="_blank"]').count() === multi.sourceIds.length);
    await page.screenshot({ path: path.join(shots, 'result-desktop.png'), fullPage: true });
    const p = await progress(page);
    check('progress: mock results do not manufacture lesson, recall or checkpoint completion', Object.keys(p.practice).length === 0 && Object.keys(p.lessons).length === 0 && Object.keys(p.quizBest).length === 0);
    await page.waitForFunction(k => !localStorage.getItem(k + ':unsynced'), key).catch(() => {});
    await page.getByRole('button', { name: 'Alle proefexamens', exact: true }).click();
    check('history: submitted attempt remains available', await page.locator('.mock-history button').count() === 1 && (await saved(page))[0].submittedAt !== undefined);
    await page.locator('.mock-set').first().getByRole('button', { name: 'Oefen zonder klok', exact: true }).click();
    await page.getByRole('button', { name: 'Proefexamen inleveren', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Inleveren', exact: true }).click();
    await page.locator('.mock-result-score').waitFor();
    check('history: a later attempt is explicitly labelled as a repeat', (await page.locator('.lead').textContent()).includes('Herhaalde poging') && (await saved(page)).length === 2 && fake.table.size > 0);
  });

  await scenario('live-timeout', async ({ page }) => {
    await page.locator('.mock-set').first().getByRole('button', { name: 'Start met tijdslimiet', exact: true }).click();
    await page.getByRole('heading', { name: 'Vraag 1 van 42', exact: true }).waitFor();
    const a = (await saved(page))[0];
    check('timing: two-hour mode uses the original start time', a.mode === 'timed' && /1(?:19|20):/.test(await page.locator('.mock-clock').textContent()));
    await page.evaluate(() => { const real = Date.now; Date.now = () => real() + 121 * 60_000; });
    await page.locator('.mock-result-score').waitFor();
    const ended = (await saved(page))[0];
    check('timing: expiry auto-submits exactly at the original deadline', ended.submittedAt === a.startedAt + 120 * 60_000 && (await page.locator('.mock-result-score').textContent()).startsWith('0 '));
    check('timing: expired work has no editable answer controls', await page.locator('.mock-question input, .mock-question select').count() === 0);
  });

  const past = Date.now() - 121 * 60_000;
  const expired = { id: 'expired', examId: exam.id, version: exam.version, mode: 'timed', startedAt: past, answers: { [exam.questions[0].id]: exam.questions[0].answer }, flagged: [], current: 0 };
  await scenario('closed-page-timeout', async ({ page }) => {
    await page.locator('.mock-result-score').waitFor();
    check('timing: reopening an elapsed saved attempt does not restart its clock', (await saved(page))[0].submittedAt === past + 120 * 60_000 && (await page.locator('.mock-result-score').textContent()).startsWith(`${max(exam.questions[0])} `));
  }, { mockAttempts: { expired }, lessons: { 'm01-l1': true }, practice: {}, custom: { keep: true } });

  await scenario('mobile-five-formats', async ({ page }) => {
    await page.locator('.mock-set').first().getByRole('button', { name: 'Oefen zonder klok', exact: true }).click();
    await page.getByRole('heading', { name: 'Vraag 1 van 42', exact: true }).waitFor();
    for (const kind of ['single', 'multi', 'number', 'dropdown', 'order']) {
      const q = exam.questions.find(item => item.kind === kind);
      await showQuestion(page, q);
      const sizes = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
      check(`mobile: ${kind} question fits a 390px screen`, sizes.content <= sizes.viewport + 1);
      if (kind === 'dropdown' || kind === 'order') await page.screenshot({ path: path.join(shots, 'mobile-' + kind + '.png'), fullPage: true });
    }
    await showQuestion(page, exam.questions[0]);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.getByRole('button', { name: 'Volgende', exact: true }).click();
    await page.getByRole('heading', { name: 'Vraag 2 van 42', exact: true }).waitFor();
    await page.waitForFunction(() => {
      const box = document.querySelector('#content h1')?.getBoundingClientRect();
      return box && box.top >= 0 && box.bottom <= innerHeight;
    });
    check('mobile: advancing from below the question brings the next heading into view', await page.locator('#content h1').evaluate(el => el === document.activeElement));
    await page.getByRole('button', { name: 'Proefexamen inleveren', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Inleveren', exact: true }).click();
    await page.locator('.mock-result-score').waitFor();
    const sizes = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
    check('mobile: result, remediation and feedback fit the screen', sizes.content <= sizes.viewport + 1);
    await page.screenshot({ path: path.join(shots, 'result-mobile.png'), fullPage: true });
  }, null, { width: 390, height: 844 });
} finally {
  await browser.close();
  fs.writeFileSync(path.join(shots, 'checks.json'), JSON.stringify(checks, null, 2) + '\n');
}
console.log(`\n${checks.filter(c => c.pass).length}/${checks.length} Wft mock checks passed.`);
if (checks.some(c => !c.pass)) process.exitCode = 1;
