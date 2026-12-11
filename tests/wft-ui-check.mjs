// Focused checks of the authored Wft course, using only a fake signed-in account.
// Install Chromium with `npx playwright install chromium`, build and start `npm run preview`, then run:
// node tests/wft-ui-check.mjs [baseUrl] [screenshotDir]
// Optional: CHROMIUM_PATH may point to a compatible system browser executable.
// All non-local requests are blocked unless handled by fake-supabase.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { install, TEST_USER } from './fake-supabase.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const base = new URL(process.argv[2] || 'http://127.0.0.1:4173/');
const shots = path.resolve(process.argv[3] || path.join(root, 'test-results/wft'));
fs.mkdirSync(shots, { recursive: true });
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'public/courses/index.json'), 'utf8'));
const meta = catalog.courses.find(c => c.id === (process.env.WFT_COURSE_ID || 'wft-basis'));
assert(meta, 'The Wft course must be listed in the actual catalog.');
const course = JSON.parse(fs.readFileSync(path.join(root, `public/courses/${meta.id}/course.json`), 'utf8'));
const lessons = course.modules.flatMap(m => m.lessons);
const byQuestion = new Map(course.practice.map(q => [q.id, q]));
const cacheKey = `coursify:${meta.id}:${TEST_USER.id}`;
const courseUrl = hash => { const url = new URL(base); url.searchParams.set('course', meta.id); url.hash = hash; return url.href; };
const refs = lesson => [...`${lesson.explain}${lesson.project || ''}`.matchAll(/\bdata-k=(['"])(.*?)\1/g)].map(m => m[2]);
const lessonFor = q => lessons.find(l => l.id === q.lessonId);
const mountedQuestions = new Set(lessons.flatMap(l => refs(l).map(id => course.kit[id]?.questionId).filter(Boolean)));
const numeric = course.practice.find(q => q.role === 'lesson' && q.kind === 'number' && mountedQuestions.has(q.id));
const hinted = course.practice.find(q => q.role === 'lesson' && q.hint && mountedQuestions.has(q.id) && q.conceptId !== numeric?.conceptId);
assert(numeric && hinted, 'The authored pilot needs a mounted numeric question and a separate question with a hint.');

const results = [];
function check(name, condition, detail = '') {
  results.push({ name, pass: !!condition, detail });
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!condition) { const error = new Error(name); error.recorded = true; throw error; }
}
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});

async function until(predicate, description, timeout = 10000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) { if (await predicate()) return; await delay(100); }
  throw new Error(`Timed out: ${description}`);
}
async function scenario(name, run, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'nl-NL', timezoneId: 'Europe/Amsterdam', reducedMotion: 'reduce', ...options });
  const blocked = [], rpc = [], requests = [], errors = [], consoleErrors = [];
  // Routes are evaluated newest first: the mock installed below owns its project URL.
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === base.origin) return route.continue();
    blocked.push(url.origin + url.pathname);
    return route.abort('blockedbyclient');
  });
  const fake = await install(context);
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.setDefaultNavigationTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('request', request => {
    const url = new URL(request.url()); requests.push(url.pathname);
    if (/\/rest\/v1\/rpc\/coursify_(exam|certificate)/.test(url.pathname)) rpc.push(url.pathname);
  });
  try {
    await run({ page, fake });
    const unexpectedConsole = consoleErrors.filter(error => !(name === 'load-recovery' && /Failed to load resource.*status of 503/.test(error)));
    check(`${name}: no runtime errors`, errors.length === 0 && unexpectedConsole.length === 0, [...errors, ...unexpectedConsole].join('; '));
    check(`${name}: isolated account, no exam/certificate RPC or SQL engine`, blocked.length === 0 && rpc.length === 0 && !requests.some(p => p.startsWith('/pglite/')) && fake.certificates.length === 0 && fake.attempts.length === 0, [...blocked, ...rpc].join('; '));
  } catch (error) {
    if (!error.recorded) { results.push({ name, pass: false, detail: error.message }); console.error(`FAIL  ${name} — ${error.message}`); }
    await page.screenshot({ path: path.join(shots, `${name}-failure.png`), fullPage: true }).catch(() => {});
  } finally { await context.close(); }
}
async function go(page, hash, heading) {
  await page.evaluate(h => { location.hash = h; }, hash);
  await page.waitForFunction(text => document.querySelector('#content h1')?.textContent?.includes(text), heading);
}
async function openLesson(page, lesson) { await go(page, lesson.id, lesson.title); }
const cardFor = (page, q) => page.locator(`[data-practice=${JSON.stringify(q.id)}]`);
const progress = page => page.evaluate(key => JSON.parse(localStorage.getItem(key) || '{}'), cacheKey);
const attempts = async (page, q) => Object.values((await progress(page)).practice || {}).filter(a => !q || a.questionId === q.id);
async function waitAttempts(page, q, count) {
  await page.waitForFunction(({ key, id, n }) => Object.values(JSON.parse(localStorage.getItem(key) || '{}').practice || {}).filter(a => a.questionId === id).length === n, { key: cacheKey, id: q.id, n: count });
  return attempts(page, q);
}
async function answer(card, question, value = question.answer) {
  if (question.kind === 'number') await card.locator('.practice-number input').fill(String(value).replace('.', ','));
  else for (const index of Array.isArray(value) ? value : [value]) await card.locator(`input[value=${JSON.stringify(String(index))}]`).check();
  await card.getByRole('button', { name: 'Controleer antwoord', exact: true }).click();
  await card.locator('.practice-result').waitFor();
}
const noOverflow = page => page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth }));

try {
  await scenario('catalog-and-content', async ({ page }) => {
    await page.goto(base.href);
    const tile = page.locator('.catalog-card').filter({ has: page.getByRole('heading', { name: meta.title, exact: true }) });
    await tile.waitFor();
    check('catalog: actual course card has a Dutch action and accurate availability notice', await tile.getByRole('link', { name: 'Open de cursus', exact: true }).count() === 1 && (await tile.textContent()).includes(meta.stage === 'course' ? 'Alle modules beschikbaar' : 'Eerste modules beschikbaar'));
    await tile.getByRole('link', { name: 'Open de cursus', exact: true }).click();
    await page.locator('.study-hero').waitFor();
    check('course: Dutch document, dedicated home and no database controls', await page.locator('html').getAttribute('lang') === 'nl' && (await page.title()).includes(meta.shortTitle) && await page.locator('#engine').count() === 0);
    await page.screenshot({ path: path.join(shots, 'home-desktop.png'), fullPage: true });
    let expected = 0, mounted = 0, practice = 0;
    for (const lesson of lessons) {
      await openLesson(page, lesson);
      const ids = refs(lesson);
      expected += ids.length;
      if (ids.length) await page.waitForFunction(() => [...document.querySelectorAll('.kblock[data-k]')].every(el => el.children.length > 0) && document.querySelector('.kblock[data-k]'));
      const actual = await page.locator('.kblock[data-k]').evaluateAll(nodes => nodes.map(el => ({ id: el.dataset.k, mounted: el.children.length > 0, question: el.querySelector('[data-practice]')?.getAttribute('data-practice') || null })));
      assert.equal(actual.length, ids.length, `${lesson.id}: embedded block count`);
      for (const [index, block] of actual.entries()) {
        assert.equal(block.id, ids[index], `${lesson.id}: block reference`);
        assert(course.kit[block.id] && block.mounted, `${lesson.id}: ${block.id} must mount`);
        if (course.kit[block.id].type === 'practice') {
          const questionId = course.kit[block.id].questionId;
          assert.equal(block.question, questionId, `${block.id}: actual mounted PracticeCard`);
          assert.equal(byQuestion.get(questionId)?.lessonId, lesson.id, `${block.id}: lesson mapping`);
          practice++;
        }
        mounted++;
      }
    }
    check('content: every authored lesson block and practice reference really mounts', expected > 0 && mounted === expected && practice === mountedQuestions.size, `${mounted}/${expected} blocks; ${practice} practice cards; ${lessons.length} lessons`);
    await openLesson(page, lessons[0]);
    await page.screenshot({ path: path.join(shots, 'first-lesson-desktop.png'), fullPage: true });
  });

  await scenario('practice-and-persistence', async ({ page, fake }) => {
    await page.goto(courseUrl(numeric.lessonId));
    const card = cardFor(page, numeric);
    await card.waitFor();
    await card.getByRole('button', { name: 'Controleer antwoord', exact: true }).click();
    await card.getByRole('alert').waitFor();
    check('number: blank input creates no attempt and returns focus', (await attempts(page, numeric)).length === 0 && await card.locator('input').evaluate(el => el === document.activeElement));
    await card.locator('.practice-number input').fill('1e3');
    await card.getByRole('button', { name: 'Controleer antwoord', exact: true }).click();
    check('number: malformed input creates no attempt', (await attempts(page, numeric)).length === 0 && await card.getByRole('alert').isVisible());
    await answer(card, numeric, numeric.answer + Math.max(100, (numeric.tolerance || 0) * 10));
    let saved = await waitAttempts(page, numeric, 1);
    check('practice: wrong first attempt is stored with authored feedback', saved[0].correct === false && saved[0].assisted === false && await card.locator('.practice-result .prose').textContent() !== '');
    await card.getByRole('button', { name: 'Opnieuw oefenen', exact: true }).click();
    await answer(card, numeric);
    saved = await waitAttempts(page, numeric, 2);
    check('practice: correct retry stays assisted', saved[1].correct === true && saved[1].assisted === true);
    await card.screenshot({ path: path.join(shots, 'practice-assisted.png') });
    await page.reload();
    await answer(cardFor(page, numeric), numeric);
    saved = await waitAttempts(page, numeric, 3);
    check('practice: reload cannot turn recent feedback into independent evidence', saved[2].assisted === true);
    await until(() => Object.keys(fake.table.get(meta.id)?.progress.practice || {}).length === 3, 'practice reaches the fake account');
    const previousIds = saved.map(a => a.id);
    await page.evaluate(key => { localStorage.removeItem(key); localStorage.removeItem(`${key}:unsynced`); }, cacheKey);
    await page.reload();
    await answer(cardFor(page, numeric), numeric);
    saved = await waitAttempts(page, numeric, 4);
    check('account: attempts restore after the browser cache is removed', previousIds.every(id => saved.some(a => a.id === id)) && saved[3].assisted === true && fake.saves > 0);

    await openLesson(page, lessonFor(hinted));
    const hintCard = cardFor(page, hinted);
    await hintCard.getByRole('button', { name: 'Geef een hint', exact: true }).click();
    const hintKey = `practice:${hinted.id}:hintAt`;
    await until(() => !!fake.table.get(meta.id)?.progress.drafts?.[hintKey], 'hint exposure reaches the fake account');
    check('hint: viewing a hint does not create an answer attempt', (await attempts(page, hinted)).length === 0);
    await page.reload();
    await answer(cardFor(page, hinted), hinted);
    const hintAttempts = await waitAttempts(page, hinted, 1);
    check('hint: correct answer after reload is still assisted', hintAttempts[0].correct && hintAttempts[0].assisted);
    const sourceCard = cardFor(page, hinted);
    await sourceCard.locator('.practice-sources summary').click();
    const hrefs = await sourceCard.locator('.practice-sources a').evaluateAll(nodes => nodes.map(a => a.getAttribute('href')));
    const expectedSources = [...new Set(hinted.sourceIds)].map(id => course.sources[id]?.url);
    check('practice: evidence links resolve to the authored course sources', hrefs.length > 0 && JSON.stringify(hrefs) === JSON.stringify(expectedSources));
    await sourceCard.screenshot({ path: path.join(shots, 'practice-sources.png') });
  });

  await scenario('review-session', async ({ page }) => {
    await page.goto(courseUrl('review'));
    await page.getByRole('heading', { name: 'Even herhalen', exact: true }).waitFor();
    check('review: unread content is not queued', await page.getByRole('button', { name: 'Start herhaling', exact: true }).count() === 0);
    const reviewLessons = lessons.filter(l => course.practice.some(q => q.lessonId === l.id && q.role === 'review')).slice(0, 2);
    assert.equal(reviewLessons.length, 2, 'The pilot must offer review questions in at least two lessons.');
    for (const lesson of reviewLessons) {
      await openLesson(page, lesson);
      await page.locator('[data-act=done]').click();
      assert.equal(await page.locator('[data-act=done]').getAttribute('aria-pressed'), 'true');
    }
    await go(page, 'home', 'Van klantvraag');
    const independently = page.locator('.study-evidence').filter({ has: page.getByRole('heading', { name: 'Zelfstandig goed', exact: true }) });
    check('evidence: marking lessons read does not award independent success', /^0\b/.test((await independently.locator('strong').textContent()).trim()));
    await go(page, 'review', 'Even herhalen');
    await page.getByRole('button', { name: 'Start herhaling', exact: true }).click();
    await page.locator('.study-session [data-practice]').waitFor();
    const label = await page.locator('.study-session-head').textContent();
    const total = Number(label.match(/van (\d+)/)?.[1]);
    assert(total > 1 && total <= 8, 'A bounded session must have more than one eligible concept.');
    check('review: starting the session moves keyboard focus to its heading', await page.locator('.study-session-label').evaluate(el => el === document.activeElement));
    for (let index = 0; index < total; index++) {
      const current = page.locator('.study-session [data-practice]');
      const id = await current.getAttribute('data-practice');
      const q = byQuestion.get(id);
      const next = page.locator('.study-session-actions button');
      assert(await next.isDisabled(), 'Next must require a checked answer.');
      await answer(current, q);
      assert.equal(await current.getAttribute('data-practice'), id, 'Saving an answer must not replace the active question.');
      assert((await page.locator('.study-session-head').textContent()).includes(`Vraag ${index + 1} van ${total}`), 'The snapshotted session stays the same size.');
      if (index === 0) {
        check('review: feedback stays on the current card until explicit Next', await next.isEnabled() && await current.locator('.practice-result').isVisible());
        await page.screenshot({ path: path.join(shots, 'review-feedback.png'), fullPage: true });
      }
      await next.click();
      if (index + 1 < total) {
        await page.waitForFunction(previous => document.querySelector('.study-session [data-practice]')?.getAttribute('data-practice') !== previous, id);
        assert(await page.locator('.study-session-label').evaluate(el => el === document.activeElement), 'Next moves focus to the new question heading.');
      }
    }
    await page.getByRole('heading', { name: 'Goed dat je het hebt teruggehaald', exact: true }).waitFor();
    check('review: the complete snapshot has a first-attempt summary', (await page.locator('.study-session-intro[role=status]').textContent()).includes(`${total} van de ${total}`) && (await attempts(page)).length === total);
    await page.screenshot({ path: path.join(shots, 'review-complete.png'), fullPage: true });
    await go(page, 'home', 'Van klantvraag');
    const retained = page.locator('.study-evidence').filter({ has: page.getByRole('heading', { name: 'Later onthouden', exact: true }) });
    check('evidence: same-day practice does not award delayed retention', /^0\b/.test((await retained.locator('strong').textContent()).trim()));
  });

  await scenario('module-progression', async ({ page }) => {
    const first = course.modules[0], second = course.modules[1];
    await page.goto(courseUrl(first.lessons[0].id));
    for (const lesson of first.lessons) {
      await openLesson(page, lesson);
      await page.locator('[data-act=done]').click();
    }
    await go(page, first.id, first.title);
    check('progression: the module page continues to the checkpoint after reading', await page.locator('.hero .btn-primary').getAttribute('href') === '#' + first.id + '-cp');
    await go(page, 'home', 'Van klantvraag');
    const next = page.locator('.study-next-card .btn-primary');
    check('progression: finishing the reading recommends its checkpoint', await next.getAttribute('href') === '#' + first.id + '-cp');
    await next.click();
    await page.locator('#quizform').waitFor();
    for (const q of first.checkpoint.quiz.filter(q => q.type === 'mc')) {
      const correct = q.options.findIndex(o => o.correct);
      await page.locator(`[data-q=${JSON.stringify(q.id)}] input[value=${JSON.stringify(String(correct))}]`).check();
    }
    await page.getByRole('button', { name: 'Controleer antwoorden', exact: true }).click();
    await page.locator('#quizresult .score').waitFor();
    await go(page, 'home', 'Van klantvraag');
    check('progression: quiz success alone still leaves the client case to do', await next.getAttribute('href') === '#' + first.id + '-cp');
    await next.click();
    await page.locator('#prac textarea').fill('Mijn eigen samenvatting van de klantvraag, de passende controle en de vervolgstap.');
    await page.locator('#prac [data-act=check]').click();
    await page.locator('#prac [data-act=self-pass]').click();
    await go(page, first.id, first.title);
    check('progression: a completed module recommends the next activity', await page.locator('.hero .btn-primary').getAttribute('href') === '#' + second.lessons[0].id);
    await go(page, 'home', 'Van klantvraag');
    check('progression: completing both parts suggests the following module', await next.getAttribute('href') === '#' + second.lessons[0].id);
    check('progression: checkpoint activity does not manufacture recall evidence', (await attempts(page)).length === 0);
  });

  await scenario('sources-roadmap-exam', async ({ page }) => {
    await page.goto(courseUrl('roadmap'));
    await page.getByRole('heading', { name: 'Jouw leerroute', exact: true }).waitFor();
    const roadmap = page.locator('.study-roadmap-item');
    check('roadmap: only available modules are actionable', await roadmap.count() === course.study.roadmap.length && await roadmap.locator('[href]').count() === course.modules.length && await page.locator('.study-roadmap-item[data-state=planned] a').count() === 0);
    await page.screenshot({ path: path.join(shots, 'roadmap-desktop.png'), fullPage: true });
    await go(page, 'sources', 'Bronnen en leerstof');
    const sources = await page.locator('.study-sources a').evaluateAll(nodes => nodes.map(a => a.getAttribute('href')));
    check('sources: all authored references and the exam profile are available', JSON.stringify(sources) === JSON.stringify(Object.values(course.sources).map(s => s.url)) && (await page.locator('.study-source-profile').textContent()).includes(course.study.exam.profile));
    await go(page, 'exam', 'Je Wft Basis-examen');
    const statistics = await page.locator('.study-exam-stats strong').allTextContents();
    const exam = course.study.exam;
    check('exam: published metadata and original practice-exam status are clear', JSON.stringify(statistics) === JSON.stringify([String(exam.questions), String(exam.minutes), String(exam.points), `${exam.passPercent}%`]) && await page.getByRole('heading', { name: course.mockExams?.length ? 'Oefen het volledige examenformat' : 'Volledige proefexamens volgen later', exact: true }).count() === 1 && (await page.locator('.study-exam-planned').textContent()).includes('geen officieel Wft-certificaat'));
    await page.goto(courseUrl('certificate'));
    await page.getByRole('heading', { name: 'Je Wft Basis-examen', exact: true }).waitFor();
    check('certificate: direct route is exam information, with no certificate action', await page.locator('#side a[href="#certificate"]').count() === 0 && await page.locator('main form').count() === 0 && await page.locator('.study-exam-planned').count() === 1);
    await page.screenshot({ path: path.join(shots, 'exam-information.png'), fullPage: true });
  });

  await scenario('mobile', async ({ page }) => {
    await page.goto(courseUrl('home'));
    await page.locator('.study-hero').waitFor();
    check('mobile: navigation drawer is closed initially', !await page.locator('#side').isVisible());
    await page.locator('.menu-btn').click();
    await page.locator('#side[data-open=true]').waitFor({ state: 'visible' });
    check('mobile: menu moves focus into the drawer and isolates the lesson', await page.evaluate(() => !!document.activeElement?.closest('#side')) && await page.locator('main').getAttribute('inert') !== null);
    await page.screenshot({ path: path.join(shots, 'mobile-menu.png') });
    await page.keyboard.press('Escape');
    await page.locator('#side').waitFor({ state: 'hidden' });
    check('mobile: Escape closes the drawer and returns focus', await page.locator('.menu-btn').evaluate(el => el === document.activeElement));
    await page.locator('.menu-btn').click();
    await page.locator('#side a[href="#roadmap"]').click();
    await page.getByRole('heading', { name: 'Jouw leerroute', exact: true }).waitFor();
    check('mobile: choosing a route closes the menu and restores content', !await page.locator('#side').isVisible() && await page.locator('main').getAttribute('inert') === null);
    const routes = [['home', 'Van klantvraag'], [numeric.lessonId, lessonFor(numeric).title], ['review', 'Even herhalen'], ['roadmap', 'Jouw leerroute'], ['sources', 'Bronnen en leerstof'], ['exam', 'Je Wft Basis-examen']];
    for (const [hash, heading] of routes) {
      await go(page, hash, heading);
      const size = await noOverflow(page);
      assert(size.scroll <= size.width + 1, `${hash}: horizontal overflow ${size.scroll}px at ${size.width}px`);
    }
    check('mobile: course, lesson, review, roadmap, sources and exam fit 390px', true);
    for (const lesson of lessons) {
      await openLesson(page, lesson);
      if (refs(lesson).length) await page.waitForFunction(() => [...document.querySelectorAll('.kblock[data-k]')].every(el => el.children.length > 0));
      const size = await noOverflow(page);
      assert(size.scroll <= size.width + 1, `${lesson.id}: horizontal overflow ${size.scroll}px at ${size.width}px`);
    }
    check('mobile: every available lesson and its interactive blocks fit 390px', true, `${lessons.length} lessons`);
    for (const mod of course.modules.slice(2)) {
      await openLesson(page, mod.lessons[0]);
      await page.screenshot({ path: path.join(shots, `${mod.id}-mobile.png`) });
    }
    await openLesson(page, lessonFor(numeric));
    await cardFor(page, numeric).scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(shots, 'mobile-practice.png') });
    await go(page, 'home', 'Van klantvraag');
    await page.screenshot({ path: path.join(shots, 'mobile-home.png'), fullPage: true });
  }, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  await scenario('load-recovery', async ({ page }) => {
    const pattern = `**/courses/${meta.id}/course.json`;
    await page.route(pattern, route => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
    await page.goto(courseUrl('home'));
    await page.locator('.boot [role=alert]').waitFor();
    check('load failure: readable error with an explicit retry', await page.getByRole('button', { name: 'Try again', exact: true }).isVisible());
    await page.unroute(pattern);
    await page.getByRole('button', { name: 'Try again', exact: true }).click();
    await page.locator('.study-hero').waitFor();
    check('load failure: retry recovers the actual Dutch course', await page.locator('html').getAttribute('lang') === 'nl');
  });
} finally {
  await browser.close();
  fs.writeFileSync(path.join(shots, 'results.json'), JSON.stringify({ course: meta.id, base: base.href, checks: results.length, passed: results.filter(r => r.pass).length, results }, null, 2) + '\n');
}
console.log(`\n${results.filter(r => r.pass).length}/${results.length} browser checks passed. Screenshots: ${shots}`);
process.exitCode = results.some(r => !r.pass) ? 1 : 0;
