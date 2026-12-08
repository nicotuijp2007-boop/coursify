import { ArrowRight, ArrowUp, Check, ChevronLeft, Clock } from 'lucide-react';
import type { ReactNode } from 'react';
import { Html } from '@/components/Html';
import { ExampleCard, ExerciseCard, MistakeCard } from '@/components/Work';
import { Banners } from '@/components/Banners';
import { Feedback, Reveal } from '@/components/ui';
import { lessonProgress } from '@/lib/course-progress';
import type { Lesson, Module } from '@/lib/types';
import { useApp } from '@/state/app';
import { courseTranslator, type CourseLanguage } from '@/lib/language';

/** Sections of a lesson page, in order. Also drives the sidebar's in-lesson navigation. */
export function lessonSections(L: Lesson, language?: CourseLanguage): { id: string; label: string }[] {
  const t = courseTranslator(language);
  return [
    { id: 'h-explain', label: t('Explanation', 'Uitleg en oefenen') },
    L.examples.length ? { id: 'h-ex', label: t('Worked examples', 'Uitgewerkte voorbeelden') } : null,
    L.mistakes.length ? { id: 'h-mis', label: t('Common mistakes', 'Veelgemaakte fouten') } : null,
    { id: 'h-exc', label: t('Exercises', 'Zelf toepassen') },
    L.project ? { id: 'h-proj', label: t('Your app', 'Jouw praktijk') } : null,
    { id: 'h-sum', label: t('In short', 'Onthouden en bronnen') },
  ].filter(Boolean) as { id: string; label: string }[];
}

function Section({ id, n, title, lead, children }: { id: string; n: number; title: string; lead?: ReactNode; children: ReactNode }) {
  return (
    <section className="section" id={id} aria-labelledby={id + '-t'}>
      <div className="section-head">
        <span className="mp-chapter-number" aria-hidden="true">{String(n).padStart(2, '0')}</span>
        <h2 id={id + '-t'} tabIndex={-1}>{title}</h2>
        {lead && <p className="muted">{lead}</p>}
      </div>
      {children}
    </section>
  );
}

export function LessonPage({ mod, idx }: { mod: Module; idx: number }) {
  const { course, P, setP, toast, isSql } = useApp();
  const t = courseTranslator(course);
  const L = mod.lessons[idx];
  const prev = idx > 0 ? mod.lessons[idx - 1] : null;
  const nextId = idx < mod.lessons.length - 1 ? mod.lessons[idx + 1].id : mod.checkpoint ? mod.id + '-cp' : null;
  const nextTitle = idx < mod.lessons.length - 1 ? `${mod.lessons[idx + 1].num} ${mod.lessons[idx + 1].title}` : t('Checkpoint', 'Modulecheck');
  const done = !!P.lessons[L.id];
  const prog = lessonProgress(course, P, L);
  const sections = lessonSections(L, course.language);
  const num = (id: string) => sections.findIndex(s => s.id === id) + 1;
  const toggleDone = () => {
    setP('lessons', L.id, done ? undefined : true);
    if (!done) toast(t('Lesson marked as done.', 'Les gemarkeerd als doorgenomen.'), 'ok');
  };

  return (
    <article>
      <header className="hero">
        <a className="crumb" href={'#' + mod.id}><ChevronLeft size={16} aria-hidden="true" />Module {mod.num} · {mod.title}</a>
        <h1 tabIndex={-1}><span className="hero-num">{L.num}</span>{L.title}</h1>
        <p className="lead">{L.goal}</p>
        <div className="hero-meta">
          <span className="mp-chip"><Clock size={14} aria-hidden="true" />≈ {L.minutes} min</span>
          <span className="mp-chip" data-tone="muted">{L.examples.length} {t('examples', 'voorbeelden')}</span>
          <span className="mp-chip" data-tone="muted">{L.exercises.length} {t('exercises', 'reflectieopdrachten')}</span>
          {prog.total > 0 && <span className="mp-chip" data-tone={prog.done === prog.total ? 'ok' : 'muted'}>{t(`${prog.done} of ${prog.total} checked`, `${prog.done} van ${prog.total} activiteiten afgerond`)}</span>}
          {done && <span className="mp-chip" data-tone="ok"><Check size={14} aria-hidden="true" />{t('Done', 'Doorgenomen')}</span>}
        </div>
      </header>
      <Banners />

      <Section id="h-explain" n={num('h-explain')} title={t('Explanation', 'Uitleg en oefenen')}><Html html={L.explain} /></Section>

      {L.examples.length > 0 && (
        <Section id="h-ex" n={num('h-ex')} title={t('Worked examples', 'Uitgewerkte voorbeelden')} lead={isSql ? 'Run each example in order: later examples and exercises build on what earlier examples create.' : t('Read each example and follow the reasoning step by step before you start the exercises.', 'Volg de redenering stap voor stap. Welke gegevens bepalen het antwoord?')}>
          {L.examples.map((ex, i) => <Reveal key={i}><ExampleCard mod={mod} idx={idx} ex={ex} i={i} /></Reveal>)}
        </Section>
      )}

      {L.mistakes.length > 0 && (
        <Section id="h-mis" n={num('h-mis')} title={t('Common mistakes', 'Veelgemaakte fouten')}>
          {L.mistakes.map((m, i) => <Reveal key={i}><MistakeCard mod={mod} idx={idx} m={m} i={i} /></Reveal>)}
        </Section>
      )}

      <Section id="h-exc" n={num('h-exc')} title={t('Exercises', 'Zelf toepassen')} lead={isSql ? <>Write your answer, run it with <kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>Enter</kbd>, then check it. The model answer unlocks after your first check.</> : t('Write your answer first, then compare it with the model answer and be honest about whether you had it.', 'Schrijf eerst je eigen antwoord. Vergelijk daarna met de uitwerking: dit is een zelfbeoordeling, geen automatisch getoetste beheersing.')}>
        {L.exercises.map((e, i) => <Reveal key={e.id}><ExerciseCard mod={mod} idx={idx} e={e} title={t(`Exercise ${i + 1}`, `Opdracht ${i + 1}`)} /></Reveal>)}
      </Section>

      {L.project && (
        <Section id="h-proj" n={num('h-proj')} title={t('Your app', 'Jouw praktijk')}>
          <div className="work-card" id="proj" data-state={P.proj[L.id] ? 'passed' : undefined}>
            <div className="work-head"><span className="mp-eyebrow">{t('Project checkpoint', 'Praktijkcheck')}</span><span className="mp-chip" data-tone="muted">{isSql ? 'harbourline-recon' : t('Practice task', 'Praktijkopdracht')}</span></div>
            <div className="work-body">
              <Html html={L.project} />
              <label className="quiz-option" style={{ cursor: 'pointer' }}>
                <input type="checkbox" id="projcb" checked={!!P.proj[L.id]} onChange={e => setP('proj', L.id, e.target.checked || undefined)} />
                <span>{t('I did this step in my own project, and it works.', 'Ik heb deze stap zelf uitgevoerd en gecontroleerd.')}</span>
              </label>
              <div aria-live="polite">{P.proj[L.id] && <Feedback tone="ok" title={t('App step done.', 'Zelfbeoordeling opgeslagen.')}>{t('Your app is ready for the next step. (This is your own report; the course cannot check your app.)', 'Je hebt aangegeven dat je deze stap hebt uitgevoerd. Dit is je eigen beoordeling; de cursus controleert dit niet automatisch.')}</Feedback>}</div>
            </div>
          </div>
        </Section>
      )}

      <Section id="h-sum" n={num('h-sum')} title={t('In short', 'Onthouden en bronnen')}>
        <div className="card">
          <ul className="ticks">{L.recap.map((r, i) => <li key={i}><span dangerouslySetInnerHTML={{ __html: r }} /></li>)}</ul>
          {L.docs.length > 0 && <p className="small muted" style={{ marginTop: 'var(--space-4)' }}>{t('Documentation:', 'Bronnen:')} {L.docs.map((d, i) => <span key={i}>{i > 0 && ' · '}<a href={d.url} target="_blank" rel="noopener">{d.label}</a></span>)}</p>}
        </div>
      </Section>

      <div className="band">
        <div>
          <p className="mp-eyebrow" style={{ color: 'var(--color-inverse-eyebrow)' }}>{t('Lesson', 'Les')} {L.num}</p>
          <h2>{done ? t('Lesson done.', 'Les doorgenomen.') : t('Finished reading and practising?', 'Klaar met lezen en oefenen?')}</h2>
          <p>{done ? (nextId ? t(`Next: ${nextTitle}.`, `Hierna: ${nextTitle}.`) : t('This was the last lesson of the module.', 'Dit was de laatste les van deze module.')) : t('Mark the lesson as done to keep your place. Exercises count on their own when you pass them.', 'Markeer de les als doorgenomen om je plek te bewaren. Je zelfstandige antwoorden en herhaling worden apart bijgehouden.')}</p>
        </div>
        <div className="btn-row">
          <button type="button" className={done ? 'btn-secondary' : 'btn-primary'} onClick={toggleDone} data-act="done" aria-pressed={done}>
            {done ? <><Check size={16} aria-hidden="true" />{t('Lesson done', 'Les doorgenomen')}</> : t('Mark lesson as done', 'Markeer als doorgenomen')}
          </button>
          {nextId && <a className={done ? 'btn-primary' : 'btn-secondary'} href={'#' + nextId}>{nextId.endsWith('-cp') ? t('Go to checkpoint', 'Naar de modulecheck') : t('Next lesson', 'Volgende les')}<ArrowRight size={16} aria-hidden="true" /></a>}
          <a className="btn-secondary" href={'#' + (prev ? prev.id : mod.id)}><ChevronLeft size={16} aria-hidden="true" />{prev ? t('Previous lesson', 'Vorige les') : t('Module overview', 'Moduleoverzicht')}</a>
          <button type="button" className="btn-secondary" onClick={() => { window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true }); }}><ArrowUp size={16} aria-hidden="true" />{t('Top', 'Naar boven')}</button>
        </div>
      </div>
    </article>
  );
}
