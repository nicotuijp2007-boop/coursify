import { ArrowRight, Check, Flag, Play, Target } from 'lucide-react';
import { Banners } from '@/components/Banners';
import { Html } from '@/components/Html';
import { Reveal } from '@/components/ui';
import { QUIZ_PASS_PERCENT, checkpointCompleted, lessonProgress, moduleProgress, nextStudyActivity } from '@/lib/course-progress';
import type { Module } from '@/lib/types';
import { useApp } from '@/state/app';
import { courseTranslator } from '@/lib/language';

export function ModulePage({ mod }: { mod: Module }) {
  const { course, P, isSql } = useApp();
  const t = courseTranslator(course);
  const pr = moduleProgress(course, P, mod);
  const nm = course.modules[course.modules.indexOf(mod) + 1];
  const unread = mod.lessons.find(l => !P.lessons[l.id]);
  const firstOpen = unread ?? mod.lessons[0];
  const nextIsCheckpoint = !!course.study && !unread && !!mod.checkpoint && !checkpointCompleted(course, P, mod);
  const nextStudy = course.study && !unread && !nextIsCheckpoint ? nextStudyActivity(course, P) : null;
  const continueHash = nextIsCheckpoint ? mod.id + '-cp' : nextStudy?.hash ?? firstOpen?.id ?? mod.id + '-cp';
  const continueLabel = nextIsCheckpoint || nextStudy?.kind === 'checkpoint' ? 'Naar de moduletoets'
    : nextStudy?.kind === 'review' ? 'Naar herhalen'
    : nextStudy ? 'Verder met de cursus'
    : mod.lessons.some(l => P.lessons[l.id]) ? t('Continue', 'Verdergaan') : t('Start the first lesson', 'Start de eerste les');
  const best = P.quizBest[mod.id];
  return (
    <>
      <header className="hero">
        <a className="crumb" href="#home">{t('Course overview', 'Cursusoverzicht')}</a>
        <h1 tabIndex={-1}><span className="hero-num">{mod.num}</span>{mod.title}</h1>
        <p className="lead">{mod.summary}</p>
        <div className="hero-meta">
          <span className="mp-chip">≈ {mod.hours} {t('hours', 'uur')}</span>
          <span className="mp-chip" data-tone="muted">{t(`${mod.lessons.length} lesson${mod.lessons.length === 1 ? '' : 's'}`, `${mod.lessons.length} ${mod.lessons.length === 1 ? 'les' : 'lessen'}`)}</span>
          {mod.checkpoint && <span className="mp-chip" data-tone="muted">{t('Checkpoint with quiz and practical', 'Modulecheck met quiz en praktijkopdracht')}</span>}
          {mod.kind !== 'core' && <span className="mp-chip" data-tone="muted">{t('Optional', 'Optioneel')}</span>}
          {pr.done > 0 && <span className="mp-chip" data-tone="ok">{pr.pct}% {t('done', 'afgerond')}</span>}
        </div>
        <a className="btn-primary" href={'#' + continueHash}><Play size={16} aria-hidden="true" />{continueLabel}</a>
      </header>
      <Banners />

      <div className="grid-2" style={{ marginTop: 'var(--space-6)' }}>
        <Reveal className="card">
          <div className="card-title"><span className="icon-badge"><Target size={18} aria-hidden="true" /></span><h2>{t('After this module you can', 'Na deze module kun je')}</h2></div>
          <ul className="ticks">{mod.objectives.map((o, i) => <li key={i}><span>{o}</span></li>)}</ul>
        </Reveal>
        <Reveal className="card" delay={80}>
          <div className="card-title"><span className="icon-badge"><Flag size={18} aria-hidden="true" /></span><h2>{t('Before you start', 'Voordat je begint')}</h2></div>
          <p className="muted">{mod.prereq && mod.prereq !== 'None' ? <>{t('Prerequisite:', 'Voorkennis:')} <strong>{String(mod.prereq)}</strong>.</> : t('No earlier module needed.', 'Je hoeft nog geen eerdere module te hebben gevolgd.')}</p>
          <p className="muted small" style={{ marginTop: 'var(--space-3)' }}>{t(`Plan about ${mod.hours} hours, including time to debug and to revise.`, `Reken op ongeveer ${mod.hours} uur, inclusief oefenen, terugkijken en herhalen.`)}</p>
        </Reveal>
      </div>

      {mod.intro && <section className="section"><Html html={mod.intro} /></section>}

      <section className="section" aria-labelledby="ls-h">
        <div className="section-head"><span className="mp-chapter-number" aria-hidden="true">{String(mod.lessons.length).padStart(2, '0')}</span><h2 id="ls-h">{t('Lessons', 'Lessen')}</h2><p className="muted">{isSql ? "Work through them in order: each lesson's database builds on the examples before it." : t('Work through the lessons in order, then use the checkpoint to apply what you have learned.', 'Werk de lessen op volgorde door. Pas daarna in de modulecheck toe wat je hebt geleerd.')}</p></div>
        <div className="lesson-list">
          {mod.lessons.map((L, i) => {
            const s = lessonProgress(course, P, L), d = !!P.lessons[L.id];
            return (
              <Reveal key={L.id} delay={i * 50}>
                <a className="card lesson-row" href={'#' + L.id}>
                  <span className="lesson-num" data-done={d}>{d ? <Check size={18} aria-label={t('done', 'doorgenomen')} /> : L.num.split('.').pop()}</span>
                  <span><span className="t">{L.num} {L.title}</span><br /><span className="d">{L.goal}</span></span>
                  <span className="r">{L.minutes} min<br />{t(`${s.done} of ${s.total} done`, `${s.done} van ${s.total} afgerond`)}</span>
                </a>
              </Reveal>
            );
          })}
          {mod.checkpoint && (
            <Reveal>
              <a className="card lesson-row" href={`#${mod.id}-cp`} style={{ background: 'var(--brand-primary-50)' }}>
                <span className="lesson-num" data-done={course.study ? checkpointCompleted(course, P, mod) : !!best?.passed}><Check size={18} aria-hidden="true" /></span>
                <span><span className="t">{t('Checkpoint', 'Moduletoets')}</span><br /><span className="d">{t(`Quiz (pass at ${QUIZ_PASS_PERCENT}%) and a timed practical task${mod.checkpoint.practical ? ` of about ${mod.checkpoint.practical.minutes} minutes` : ''}.`, `Oefenquiz (richtlijn ${QUIZ_PASS_PERCENT}%)${mod.checkpoint.practical ? ` en een praktijkopdracht van circa ${mod.checkpoint.practical.minutes} minuten met zelfbeoordeling` : ''}.`)}</span></span>
                <span className="r">{best ? `Quiz ${best.score}%` : ''}</span>
              </a>
            </Reveal>
          )}
        </div>
      </section>

      {nm && (
        <a className="band" href={'#' + nm.id} style={{ textDecoration: 'none' }}>
          <div><p className="mp-eyebrow" style={{ color: 'var(--color-inverse-eyebrow)' }}>{t("What's next", 'Hierna')}</p><h2>Module {nm.num}: {nm.title}</h2><p>{nm.summary}</p></div>
          <span className="btn-primary" style={{ justifySelf: 'start' }}>{t(`Go to module ${nm.num}`, `Naar module ${nm.num}`)}<ArrowRight size={16} aria-hidden="true" /></span>
        </a>
      )}
    </>
  );
}
