import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BookOpen, Check, Clock, Flag, GraduationCap } from 'lucide-react';
import { Banners } from '@/components/Banners';
import { useApp } from '@/state/app';
import {
  gradeMockQuestion, mockAnswerText, mockDeadline, mockExpired, mockMaxPoints, mockResult,
  newMockAttempt, readMockAttempts, type MockAnswer, type MockAttempt, type MockExam, type MockQuestion,
} from '@/lib/mock-exam';
import { checkpointCompleted } from '@/lib/course-progress';
import '@/styles/mock-exam.css';

const sectionName = { kb: 'Kennis en begrip', pg: 'Professioneel gedrag', vc: 'Vaardigheden en competenties' };
const points = (n: number) => n.toLocaleString('nl-NL', { maximumFractionDigits: 3 });
const displayDate = (n: number) => new Date(n).toLocaleString('nl-NL', { timeZone: 'Europe/Amsterdam', dateStyle: 'medium', timeStyle: 'short' });
function clock(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function AnswerInput({ question: q, answer, onChange, disabled }: { question: MockQuestion; answer: MockAnswer | undefined; onChange: (value: MockAnswer) => void; disabled: boolean }) {
  const legend = 'Jouw antwoord';
  if (q.kind === 'number') return <div className="practice-number">
    <label htmlFor={'mock-' + q.id}>{legend}{q.unit ? ' (' + q.unit + ')' : ''}</label>
    <input id={'mock-' + q.id} type="text" inputMode="decimal" autoComplete="off" disabled={disabled}
      value={typeof answer === 'string' || typeof answer === 'number' ? answer : ''} onChange={e => onChange(e.target.value)}
      aria-describedby={'format-' + q.id} />
    <p id={'format-' + q.id} className="small muted">Gebruik een komma voor decimalen, bijvoorbeeld 1250,50. Vul alleen het getal in.</p>
  </div>;
  if (q.kind === 'dropdown') return <fieldset className="mock-dropdowns" disabled={disabled}><legend>{legend}</legend>
    {(q.parts ?? []).map((part, i) => <label key={i} htmlFor={q.id + '-part-' + i}>{part.label}
      <select id={q.id + '-part-' + i} value={Array.isArray(answer) ? answer[i] ?? -1 : -1} onChange={e => {
        const values = q.parts!.map((_, j) => Array.isArray(answer) ? answer[j] ?? -1 : -1);
        values[i] = Number(e.target.value); onChange(values);
      }}><option value={-1}>Kies een antwoord</option>{part.options.map((text, j) => <option value={j} key={j}>{text}</option>)}</select>
    </label>)}
  </fieldset>;
  if (q.kind === 'order') {
    const saved = Array.isArray(answer) && answer.length === q.options!.length && new Set(answer).size === answer.length
      && answer.every(i => Number.isInteger(i) && i >= 0 && i < q.options!.length);
    const order = saved ? answer : q.options!.map((_, i) => i);
    const move = (from: number, to: number) => { const next = [...order]; [next[from], next[to]] = [next[to], next[from]]; onChange(next); };
    return <fieldset className="mock-order" disabled={disabled}><legend>{legend}</legend>
      <p className="small muted">Zet de stappen in volgorde met de pijlen. Bevestig de volgorde ook als je niets wilt verplaatsen.</p>
      <ol>{order.map((option, i) => <li key={option}><span className="mock-order-position">{i + 1}</span><span>{q.options![option]}</span><div>
        <button type="button" className="btn-secondary btn-sm" aria-label={'Verplaats stap ' + (i + 1) + ' omhoog'} disabled={disabled || i === 0} onClick={() => move(i, i - 1)}><ArrowUp size={15} /></button>
        <button type="button" className="btn-secondary btn-sm" aria-label={'Verplaats stap ' + (i + 1) + ' omlaag'} disabled={disabled || i === order.length - 1} onClick={() => move(i, i + 1)}><ArrowDown size={15} /></button>
      </div></li>)}</ol>
      <button type="button" className="btn-secondary" disabled={disabled} onClick={() => onChange([...order])}>{saved ? 'Volgorde opgeslagen' : 'Bevestig deze volgorde'}{saved && <Check size={16} />}</button>
    </fieldset>;
  }
  const selected = Array.isArray(answer) ? answer : [];
  return <fieldset className="practice-options" disabled={disabled}><legend>{legend}</legend>
    {(q.options ?? []).map((option, i) => {
      const checked = q.kind === 'single' ? answer === i : selected.includes(i);
      return <label className={'practice-option quiz-opt' + (checked ? ' selected' : '')} key={i}>
        <input type={q.kind === 'single' ? 'radio' : 'checkbox'} name={q.id} checked={checked} onChange={() => onChange(q.kind === 'single' ? i : checked ? selected.filter(v => v !== i) : [...selected, i])} />
        <span>{option}</span>
      </label>;
    })}
  </fieldset>;
}

export function MockExamPage() {
  const { course, P, setP, confirm } = useApp();
  const exams = course.mockExams ?? [];
  const attempts = readMockAttempts(P.mockAttempts, exams);
  const [selectedId, setSelectedId] = useState<string | null>(() => attempts.find(a => a.submittedAt === undefined && a.abandonedAt === undefined)?.id ?? null);
  const [now, setNow] = useState(Date.now);
  const [onlyMissed, setOnlyMissed] = useState(true);
  const attempt = attempts.find(a => a.id === selectedId);
  const exam = attempt ? exams.find(e => e.id === attempt.examId)! : undefined;
  const active = !!attempt && attempt.submittedAt === undefined && attempt.abandonedAt === undefined;
  const latest = useRef(attempt);
  latest.current = attempt;
  const heading = useRef<HTMLHeadingElement>(null);

  const save = (next: MockAttempt) => { latest.current = next; setP('mockAttempts', next.id, next); };
  const finish = () => {
    const a = latest.current;
    if (!a || a.submittedAt !== undefined || a.abandonedAt !== undefined || !exam) return;
    const deadline = mockDeadline(exam, a), time = Date.now();
    save({ ...a, submittedAt: deadline === null ? time : Math.min(time, deadline) });
  };
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [selectedId, active]);
  useEffect(() => {
    if (active && exam && attempt && mockExpired(exam, attempt, now)) finish();
  }, [selectedId, active, now]); // the latest answers are read from the ref
  const questionId = active && exam && attempt ? exam.questions[attempt.current].id : null;
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [questionId, selectedId, active]);

  const update = (patch: Partial<Pick<MockAttempt, 'answers' | 'flagged' | 'current'>>) => {
    const a = latest.current;
    if (!a || !exam || a.submittedAt !== undefined || a.abandonedAt !== undefined) return;
    if (mockExpired(exam, a)) { finish(); return; }
    save({ ...a, ...patch });
  };
  const start = (set: MockExam, mode: MockAttempt['mode']) => {
    const previous = attempts.find(a => a.examId === set.id && a.submittedAt === undefined && a.abandonedAt === undefined);
    if (previous) { setSelectedId(previous.id); setNow(Date.now()); return; }
    const a = newMockAttempt(set, mode, crypto.randomUUID());
    save(a); setSelectedId(a.id); setNow(Date.now()); setOnlyMissed(true);
  };
  const submit = async () => {
    const a = latest.current;
    if (!a || !exam) return;
    const missing = exam.questions.filter(q => !gradeMockQuestion(q, a.answers[q.id]).complete).length;
    const message = missing
      ? 'Er zijn ' + missing + ' vragen zonder volledig geldig antwoord. Lege onderdelen leveren geen punten op. Na inleveren kun je de antwoorden en uitleg bekijken.'
      : 'Je antwoorden worden nagekeken. Daarna kun je per vraag de uitleg bekijken en gericht verder oefenen.';
    if (await confirm('Proefexamen inleveren?', message, 'Inleveren')) finish();
  };
  const lessons = course.modules.flatMap(m => m.lessons);
  const completedModules = course.modules.filter(m => m.lessons.every(l => P.lessons[l.id]) && checkpointCompleted(course, P, m)).length;

  if (active && exam && attempt) {
    const q = exam.questions[attempt.current], result = mockResult(exam, attempt);
    const deadline = mockDeadline(exam, attempt), expired = mockExpired(exam, attempt, now);
    const flagged = attempt.flagged.includes(q.id);
    return <>
      <header className="hero study-heading mock-heading"><a className="crumb" href="#exam"><ArrowLeft size={15} />Over het examen</a><div className="mp-eyebrow">{exam.title}</div>
        <h1 ref={heading} tabIndex={-1}>Vraag {attempt.current + 1} van {exam.questions.length}</h1>
        <p className="lead">{sectionName[q.section]} · maximaal {mockMaxPoints(q)} {mockMaxPoints(q) === 1 ? 'punt' : 'punten'}</p>
      </header>
      <Banners />
      <div className="mock-toolbar">
        <span className={'mock-clock' + (deadline !== null && deadline - now < 300_000 ? ' urgent' : '')}><Clock size={18} />
          {deadline === null ? 'Oefenen zonder klok' : <><span className="sr-only">Resterende tijd: </span><span aria-live="off">{clock(deadline - now)}</span></>}
        </span>
        <span>{result.complete} van {exam.questions.length} volledig beantwoord</span>
        <button type="button" className="btn-secondary btn-sm" onClick={() => update({ flagged: flagged ? attempt.flagged.filter(id => id !== q.id) : [...attempt.flagged, q.id] })} aria-pressed={flagged}><Flag size={15} />{flagged ? 'Gemarkeerd' : 'Markeren'}</button>
      </div>
      <div className="mock-workspace">
        <section className="card mock-question" aria-label={'Vraag ' + (attempt.current + 1)}>
          {q.case && <div className="mock-case"><div className="mp-eyebrow">Klantdossier</div><p>{q.case}</p></div>}
          <h2>{q.prompt}</h2>
          {(q.kind === 'multi' || q.kind === 'dropdown' || q.kind === 'order') && <p className="small muted mock-scoring">{q.scoring === 'all' ? 'Deze vraag levert alleen punten op als het hele antwoord juist is.' : 'Bij deze vraag zijn deelpunten mogelijk.'}</p>}
          <AnswerInput key={q.id} question={q} answer={attempt.answers[q.id]} disabled={expired} onChange={value => {
            const a = latest.current!;
            update({ answers: { ...a.answers, [q.id]: value } });
          }} />
          <div className="mock-question-actions">
            <button type="button" className="btn-secondary" disabled={attempt.current === 0} onClick={() => update({ current: attempt.current - 1 })}><ArrowLeft size={16} />Vorige</button>
            {attempt.current < exam.questions.length - 1
              ? <button type="button" className="btn-primary" onClick={() => update({ current: attempt.current + 1 })}>Volgende<ArrowRight size={16} /></button>
              : <button type="button" className="btn-primary" onClick={submit}>Inleveren<Check size={16} /></button>}
          </div>
        </section>
        <aside className="card mock-navigation" aria-label="Vragennavigatie">
          <h2>Jouw vragen</h2><p className="small muted">Een vinkje betekent ingevuld. Je ziet na inleveren wat juist was.</p>
          <ol>{exam.questions.map((item, i) => {
            const done = gradeMockQuestion(item, attempt.answers[item.id]).complete;
            const flag = attempt.flagged.includes(item.id);
            return <li key={item.id}><button type="button" onClick={() => update({ current: i })}
              aria-current={i === attempt.current ? 'step' : undefined} data-done={done} data-flagged={flag}
              aria-label={'Vraag ' + (i + 1) + (done ? ', ingevuld' : ', nog niet volledig ingevuld') + (flag ? ', gemarkeerd' : '')}>
              {i + 1}{flag ? <Flag size={10} /> : done ? <Check size={10} /> : null}
            </button></li>;
          })}</ol>
          <button type="button" className="btn-primary" onClick={submit}>Proefexamen inleveren</button>
          <button type="button" className="btn-ghost" onClick={() => setSelectedId(null)}>Terug naar overzicht</button>
          <p className="small muted">{deadline === null ? 'Je antwoorden worden met je voortgang bewaard. Je kunt later verder.' : 'De klok loopt ook door als je deze pagina sluit. Je antwoorden worden tussentijds bewaard.'}</p>
        </aside>
      </div>
    </>;
  }

  if (attempt?.submittedAt !== undefined && exam) {
    const result = mockResult(exam, attempt);
    const previous = attempts.filter(a => a.examId === exam.id && a.startedAt < attempt.startedAt);
    const items = result.questions.filter(q => !onlyMissed || !q.correct);
    const repair = result.repairLessonIds.map(id => lessons.find(l => l.id === id)).filter(l => !!l).slice(0, 6);
    return <>
      <header className="hero study-heading"><button className="btn-ghost" onClick={() => setSelectedId(null)}><ArrowLeft size={15} />Alle proefexamens</button>
        <div className="mp-eyebrow">{exam.title} · {attempt.mode === 'timed' ? 'Met tijdslimiet' : 'Zonder klok'}</div>
        <h1 ref={heading} tabIndex={-1}>Bekijk wat je al kunt</h1><p className="lead">{displayDate(attempt.submittedAt)} · {previous.length ? 'Herhaalde poging: je hebt deze vragenset eerder geopend.' : 'Eerste poging met deze vragenset.'}</p>
      </header>
      <Banners />
      <section className="card mock-result" aria-label="Oefenresultaat">
        <GraduationCap size={30} /><div><strong className="mock-result-score">{points(result.points)} <small>/ {result.max} punten</small></strong>
          <h2>{result.passed ? 'De oefengrens is behaald' : 'Er zijn nog punten te winnen'}</h2>
          <p>De grens in deze oefening is {points(result.threshold)} punten (68%). {attempt.mode === 'untimed' ? 'Deze poging was zonder tijdslimiet.' : 'Deze poging had een tijdslimiet van ' + exam.minutes + ' minuten.'}</p>
          <p className="small muted">Dit zijn originele oefenvragen. Deze score voorspelt je officiële uitslag niet en levert geen Wft-certificaat op. Gebruik nieuwe vragen en later herhalen om je voorbereiding te beoordelen.</p>
        </div>
      </section>
      <div className="mock-section-scores">{result.sections.map(s => <div className="card" key={s.section}><h2>{sectionName[s.section]}</h2><strong>{points(s.points)} <small>/ {s.max}</small></strong></div>)}</div>
      {repair.length > 0 && <section className="section"><h2>Hier kun je gericht verder</h2><p className="muted">Deze lessen horen bij vragen waarop je punten miste.</p><div className="mock-repair-links">
        {repair.map(l => <a className="card" key={l.id} href={'#' + l.id}><BookOpen size={18} /><span>{l.num} {l.title}</span><ArrowRight size={15} /></a>)}
      </div></section>}
      <section className="section" aria-label="Antwoorden en uitleg"><div className="study-section-title"><h2>Antwoorden en uitleg</h2>
        <label className="mock-filter"><input type="checkbox" checked={onlyMissed} onChange={e => setOnlyMissed(e.target.checked)} />Alleen vragen met gemiste punten</label></div>
        {!items.length && <p>Bij deze poging zijn alle punten behaald. Zet het filter uit om alle uitleg te bekijken.</p>}
        <div className="mock-feedback">{items.map(item => <details className="card" key={item.question.id}>
          <summary><span>Vraag {exam.questions.indexOf(item.question) + 1} · {sectionName[item.question.section]}</span><strong>{points(item.points)} / {item.max}</strong></summary>
          {item.question.case && <p className="mock-case">{item.question.case}</p>}
          <h3>{item.question.prompt}</h3>
          <p><strong>Jouw antwoord:</strong> {mockAnswerText(item.question, attempt.answers[item.question.id])}</p>
          <p><strong>Juiste antwoord:</strong> {mockAnswerText(item.question, item.question.answer)}</p>
          <p className="mock-explanation">{item.question.explanation}</p>
          <div className="mock-feedback-links">{item.question.lessonIds.map(id => {
            const l = lessons.find(l => l.id === id); return l ? <a href={'#' + id} key={id}>Les {l.num}: {l.title}</a> : null;
          })}</div>
          <p className="small muted">Bronnen: {item.question.sourceIds.map((id, i) => {
            const s = course.sources?.[id]; return s ? <span key={id}>{i ? ' · ' : ''}<a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a></span> : null;
          })}</p>
        </details>)}</div>
      </section>
      <div className="btn-row"><button type="button" className="btn-primary" onClick={() => setSelectedId(null)}>Terug naar proefexamens<ArrowRight size={16} /></button><a className="btn-secondary" href="#review">Even herhalen</a></div>
    </>;
  }

  return <>
    <header className="hero study-heading"><a className="crumb" href="#exam"><ArrowLeft size={15} />Over het examen</a>
      <div className="mp-eyebrow">Toepassen onder examenomstandigheden</div><h1 ref={heading} tabIndex={-1}>Jouw proefexamens</h1>
      <p className="lead">Nieuwe dossiers, gemengde onderwerpen en de puntverdeling van Wft Basis. Kies een rustige oefenronde of plan één blok van twee uur.</p>
    </header>
    <Banners />
    <div className="study-release-note"><BookOpen size={19} /><p><strong>{completedModules} van de {course.modules.length} modules afgerond.</strong> Je mag zelf kiezen wanneer je een proefexamen probeert. De uitslag is het bruikbaarst nadat je de leerstof hebt doorlopen.</p></div>
    <section className="mock-set-grid" aria-label="Beschikbare proefexamens">{exams.map(set => {
      const unfinished = attempts.find(a => a.examId === set.id && a.submittedAt === undefined && a.abandonedAt === undefined);
      const completed = attempts.filter(a => a.examId === set.id && a.submittedAt !== undefined);
      return <div className="card mock-set" key={set.id}><div className="mp-eyebrow">{completed.length ? completed.length + ' afgeronde poging(en)' : 'Nog geen afgeronde poging'}</div>
        <h2>{set.title}</h2><p>{set.description}</p><div className="mock-set-meta"><span>{set.questions.length} vragen</span><span>{set.questions.reduce((n, q) => n + mockMaxPoints(q), 0)} punten</span><span>{set.minutes} minuten</span></div>
        {unfinished ? <><button type="button" className="btn-primary" onClick={() => { setSelectedId(unfinished.id); setNow(Date.now()); }}>{mockExpired(set, unfinished) ? 'Bekijk afgelopen poging' : 'Ga verder met je poging'}<ArrowRight size={16} /></button>
          <p className="small muted">{unfinished.mode === 'timed' ? 'De oorspronkelijke eindtijd blijft gelden.' : 'Je oefent zonder klok.'}</p></>
          : <div className="btn-row"><button type="button" className="btn-primary" onClick={() => start(set, 'timed')}>Start met tijdslimiet<Clock size={16} /></button><button type="button" className="btn-secondary" onClick={() => start(set, 'untimed')}>Oefen zonder klok</button></div>}
      </div>;
    })}</section>
    <section className="section prose"><h2>Zo gebruik je de uitslag</h2><p>Je krijgt de uitleg nadat je hebt ingeleverd. Reken eerst zelf, gebruik bij een getal de gevraagde afronding en markeer twijfelvragen om later terug te kijken. Bij keuzelijsten, meerdere juiste antwoorden en volgordes kunnen deelpunten worden toegekend; een afwijkende alles-of-nietsregel staat bij de vraag.</p>
      <p>Een herhaling van dezelfde vragenset is nuttig om fouten te begrijpen. Je herkent dan wel eerdere vragen. Vergelijk daarom ook je eerste pogingen op verschillende sets en wat je op een latere dag nog weet.</p>
      <a href="https://cdfd.nl/wp-content/uploads/2026/09/Puntentelling-per-vraagsoort.pdf" target="_blank" rel="noopener noreferrer">Officiële uitleg van de puntentelling</a>
    </section>
    {attempts.some(a => a.submittedAt !== undefined) && <section className="section"><h2>Eerdere pogingen</h2><div className="mock-history">
      {attempts.filter(a => a.submittedAt !== undefined).map(a => { const set = exams.find(e => e.id === a.examId)!, r = mockResult(set, a); return <button type="button" className="card" key={a.id} onClick={() => { setSelectedId(a.id); setOnlyMissed(true); }}>
        <span><strong>{set.title}</strong><small>{displayDate(a.submittedAt!)} · {a.mode === 'timed' ? 'Met tijdslimiet' : 'Zonder klok'}</small></span><strong>{points(r.points)} / {r.max}</strong><ArrowRight size={16} />
      </button>; })}
    </div></section>}
  </>;
}
