import { useEffect, useId, useRef, useState } from 'react';
import { BookOpen, Check, Lightbulb, PencilLine, RotateCcw } from 'lucide-react';
import { Feedback } from './ui';
import { useApp } from '@/state/app';
import { gradePracticeAnswer, recentlyAssisted, type PracticeAttempt, type PracticeQuestion } from '@/lib/study';

export interface PracticeCardProps {
  question: PracticeQuestion;
  mode?: 'lesson' | 'review';
  blockId?: string;
  onAnswered?: (attempt: PracticeAttempt) => void;
}

/** The key resets local inputs only when the caller explicitly moves to a different question. */
export function PracticeCard(props: PracticeCardProps) {
  return <QuestionCard key={`${props.mode ?? 'lesson'}:${props.question.id}`} {...props} />;
}

function QuestionCard({ question, mode = 'lesson', blockId, onAnswered }: PracticeCardProps) {
  const { course, P, setP } = useApp();
  const uid = useId();
  const [single, setSingle] = useState<number | null>(null);
  const [multi, setMulti] = useState<number[]>([]);
  const [number, setNumber] = useState('');
  const [hint, setHint] = useState(false);
  const [retried, setRetried] = useState(false);
  const [result, setResult] = useState<PracticeAttempt | null>(null);
  const [error, setError] = useState<string | null>(null);
  const checking = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const hintKey = `practice:${question.id}:hintAt`;
  const questions = course.practice ?? [];

  useEffect(() => {
    if (retried && !result) formRef.current?.querySelector<HTMLInputElement>('input')?.focus();
  }, [retried, result]);

  const showHint = () => {
    if (!hint) setP('drafts', hintKey, new Date().toISOString());
    setHint(true);
  };
  const check = () => {
    if (result || checking.current) return;
    const answer = question.kind === 'number' ? number : question.kind === 'multi' ? multi : single;
    const grade = gradePracticeAnswer(question, answer);
    if (!grade.valid) { setError(grade.error ?? 'Controleer je antwoord.'); formRef.current?.querySelector<HTMLInputElement>('input')?.focus(); return; }
    checking.current = true;
    const now = Date.now();
    const attempt: PracticeAttempt = {
      id: globalThis.crypto?.randomUUID?.() ?? `practice-${now}-${Math.random().toString(36).slice(2)}`,
      questionId: question.id, conceptId: question.conceptId, familyId: question.familyId,
      at: new Date(now).toISOString(), correct: grade.correct,
      assisted: hint || retried || recentlyAssisted(question, P.practice, questions, now, P.drafts[hintKey]),
      mode, answer: answer as PracticeAttempt['answer'],
    };
    setError(null); setResult(attempt);
    setP('practice', attempt.id, attempt);
    if (blockId && grade.correct) setP('kit', blockId, true);
    onAnswered?.(attempt);
  };
  const retry = () => {
    setResult(null); setError(null); setSingle(null); setMulti([]); setNumber(''); setRetried(true);
    checking.current = false;
    inputRef.current?.focus();
  };
  const sources = [...new Set(question.sourceIds)].flatMap(id => {
    const source = course.sources?.[id];
    return source && /^https?:\/\//.test(source.url) ? [{ id, ...source }] : [];
  });
  const help = question.kind === 'number'
    ? 'Gebruik een komma voor decimalen, bijvoorbeeld 1250,50. Een punt met drie cijfers erachter is een duizendtalscheiding: 1.250 is 1250. Een decimale punt mag ook, bijvoorbeeld 1250.50.'
    : question.kind === 'multi' ? 'Selecteer alle juiste antwoorden. Deze oefening is goed als je precies de juiste combinatie kiest.' : 'Kies één antwoord.';

  return (
    <section className="work-card practice-card" data-practice={question.id} aria-labelledby={`${uid}-title`}>
      <div className="work-head">
        <span className="mp-eyebrow" id={`${uid}-title`}><PencilLine size={16} aria-hidden="true" />{mode === 'review' ? 'Actief herhalen' : 'Zelf aan de slag'}</span>
        {result && <span className="mp-chip" data-tone={result.correct ? 'ok' : 'warn'}>{result.correct ? <Check size={14} aria-hidden="true" /> : null}{result.correct ? 'Goed beantwoord' : 'Nog oefenen'}</span>}
      </div>
      <div className="work-body">
        <div className="prose practice-prompt" dangerouslySetInnerHTML={{ __html: question.prompt }} />
        <form ref={formRef} onSubmit={event => { event.preventDefault(); check(); }}>
          <p className="muted small" id={`${uid}-help`}>{help}</p>
          {question.kind === 'number' ? (
            <div className="practice-number">
              <label htmlFor={`${uid}-number`}>Jouw antwoord{question.unit ? ` (${question.unit})` : ''}</label>
              <input ref={inputRef} className="input" id={`${uid}-number`} type="text" inputMode="decimal" autoComplete="off"
                value={number} disabled={!!result} onChange={event => { setNumber(event.target.value); setError(null); }}
                aria-describedby={`${uid}-help${error ? ` ${uid}-error` : ''}`} aria-invalid={!!error} />
            </div>
          ) : (
            <fieldset className="practice-options" aria-describedby={`${uid}-help${error ? ` ${uid}-error` : ''}`} disabled={!!result}>
              <legend className="sr-only">Jouw antwoord</legend>
              {(question.options ?? []).map((option, index) => {
                const selected = question.kind === 'single' ? single === index : multi.includes(index);
                return (
                  <label key={index} className={`opt practice-option${selected ? ' selected' : ''}`}>
                    <input type={question.kind === 'single' ? 'radio' : 'checkbox'} name={`${uid}-answer`} value={index} checked={selected}
                      onChange={() => {
                        if (question.kind === 'single') setSingle(index);
                        else setMulti(current => current.includes(index) ? current.filter(i => i !== index) : [...current, index]);
                        setError(null);
                      }} />
                    <span dangerouslySetInnerHTML={{ __html: option }} />
                  </label>
                );
              })}
            </fieldset>
          )}
          {error && <p className="practice-input-error" role="alert" id={`${uid}-error`}>{error}</p>}
          {!result && <div className="btn-row practice-actions">
            <button type="submit" className="btn-primary">Controleer antwoord</button>
            {question.hint && <button type="button" className="btn-secondary" disabled={hint} onClick={showHint}><Lightbulb size={16} aria-hidden="true" />{hint ? 'Hint geopend' : 'Geef een hint'}</button>}
          </div>}
        </form>
        {hint && !result && <Feedback tone="info" title="Hint"><div className="prose" dangerouslySetInnerHTML={{ __html: question.hint! }} /><p className="small">Deze poging telt als oefenen met hulp.</p></Feedback>}
        {result && <div className="practice-result" aria-live="polite">
          <Feedback tone={result.correct ? 'ok' : 'warn'} title={result.correct ? 'Goed! Dit is de redenering.' : 'Bekijk de redenering en probeer het nog eens.'}>
            <div className="prose" dangerouslySetInnerHTML={{ __html: question.explanation }} />
          </Feedback>
          <p className="muted small">{result.assisted
            ? 'Opgeslagen als oefenen met hulp of een recente herhaling. Een nieuwe vraag op een later moment controleert wat je zelfstandig onthoudt.'
            : result.correct ? 'Zelfstandig goed beantwoord. Een latere vraag controleert wat je blijft onthouden.'
              : 'Je poging is opgeslagen. Dit onderwerp komt terug met een andere vraag.'}</p>
          {!result.correct && <button type="button" className="btn-secondary" onClick={retry}><RotateCcw size={15} aria-hidden="true" />Opnieuw oefenen</button>}
        </div>}
        {sources.length > 0 && <details className="practice-sources">
          <summary><BookOpen size={14} aria-hidden="true" />Bronnen en onderbouwing</summary>
          <ul>{sources.map(source => <li key={source.id}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a>{source.section ? ` · ${source.section}` : ''}{source.referenceDate ? <span className="muted"> · referentiedatum {source.referenceDate}</span> : null}</li>)}</ul>
        </details>}
      </div>
    </section>
  );
}
