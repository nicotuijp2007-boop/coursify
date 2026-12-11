// Interactive teaching blocks embedded in lesson HTML as <div class="kblock" data-k="id">.
// Behaviour ported from the original course renderers (legacy.html, K.*). A block counts as done
// (progress map `kit`) on the same events as before.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Feedback, Inline, type FbTone } from '@/components/ui';
import { PracticeCard } from '@/components/Practice';
import { inline } from '@/lib/inline';
import { courseTranslator } from '@/lib/language';
import { useApp } from '@/state/app';

/* eslint-disable @typescript-eslint/no-explicit-any */
type B = any;
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function useDone(id: string) {
  const { P, setP } = useApp();
  return [!!P.kit[id], () => { if (!P.kit[id]) setP('kit', id, true); }] as const;
}

function Card({ tag, title, done, children }: { tag: string; title?: string; done?: boolean; children: ReactNode }) {
  const t = courseTranslator(useApp().course);
  const tags: Record<string, string> = {
    Question: 'Vraag', Sort: 'Sorteren', 'Spot the errors': 'Zoek de fouten', Dilemma: 'Dilemma',
    Predict: 'Voorspel', Perspectives: 'Perspectieven', 'Build it': 'Zet in volgorde', 'How it works': 'Stap voor stap',
  };
  return (
    <div className="kit" data-done={done || undefined}>
      <div className="kit-head"><span className="mp-eyebrow">{t(tag, tags[tag] || tag)}{done ? t(' · done', ' · afgerond') : ''}</span>{title && <Inline className="t" text={title} />}</div>
      <div className="kit-body">{children}</div>
    </div>
  );
}

type Fb = { tone: FbTone; title?: string; html: string } | null;
const FbView = ({ fb }: { fb: Fb }) => <div aria-live="polite">{fb && <Feedback key={fb.html + fb.title} tone={fb.tone} title={fb.title} html={fb.html} />}</div>;

function KTable({ head, rows, caption }: { head: string[]; rows: string[][]; caption?: string }) {
  return (
    <div className="prose" style={{ maxWidth: 'none' }}>
      <table>
        {caption && <caption className="res-label" style={{ textAlign: 'left' }}>{caption}</caption>}
        <thead><tr>{head.map((x, i) => <th key={i} scope="col" dangerouslySetInnerHTML={{ __html: inline(x) }} />)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((x, j) => <td key={j} dangerouslySetInnerHTML={{ __html: inline(x) }} />)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function Mc({ b }: { b: B }) {
  const tr = courseTranslator(useApp().course);
  const [done, markDone] = useDone(b.id);
  const [pick, setPick] = useState<number | null>(null);
  const good = b.options.findIndex((x: B) => x.correct);
  const o = pick === null ? null : b.options[pick];
  return (
    <Card tag="Question" title={b.question} done={done}>
      <div className="opts">
        {b.options.map((x: B, i: number) => (
          <button key={i} type="button" className={`opt${pick !== null && i === good ? ' is-ok' : ''}${pick === i && i !== good ? ' is-err' : ''}`} disabled={pick !== null}
            onClick={() => { setPick(i); if (x.correct) markDone(); }}>
            <span className="k">{String.fromCharCode(65 + i)}</span><Inline text={x.text} />
          </button>
        ))}
      </div>
      <FbView fb={o ? (o.correct ? { tone: 'ok', title: tr('Correct', 'Goed'), html: inline(o.why) } : { tone: 'err', title: tr('Not quite', 'Nog niet helemaal'), html: inline(o.why + ' ' + (b.options[good].why || '')) }) : null} />
      {o && !o.correct && <div><button type="button" className="btn-secondary" onClick={() => setPick(null)}>{tr('Try again', 'Opnieuw proberen')}</button></div>}
    </Card>
  );
}

function FlipCards({ b }: { b: B }) {
  const tr = courseTranslator(useApp().course);
  const [, markDone] = useDone(b.id);
  const [flipped, setFlipped] = useState<boolean[]>(() => b.cards.map(() => false));
  const seen = useRef(new Set<number>());
  return (
    <div className="flips">
      {b.cards.map((cd: B, i: number) => (
        <button key={i} type="button" className="flip" aria-pressed={flipped[i]}
          onClick={() => { setFlipped(f => f.map((v, j) => (j === i ? !v : v))); seen.current.add(i); if (seen.current.size === b.cards.length) markDone(); }}>
          <span className="flip-inner">
            <span className="flip-face front">{cd.front}<small>{cd.hint || tr('Select to turn over', 'Tik om de kaart om te draaien')}</small></span>
            <span className="flip-face back" dangerouslySetInnerHTML={{ __html: inline(cd.back) }} />
          </span>
        </button>
      ))}
    </div>
  );
}

function Sort({ b }: { b: B }) {
  const tr = courseTranslator(useApp().course);
  const [done, markDone] = useDone(b.id);
  const [placed, setPlaced] = useState<Record<number, number>>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [fb, setFb] = useState<Fb>(null);
  const chip = (i: number) => {
    const it = b.items[i];
    const state = checked && placed[i] !== undefined ? (String(placed[i]) === String(it.cat) ? ' is-ok' : ' is-err') : '';
    return <button key={i} type="button" className={`chip-btn${state}${placed[i] !== undefined && !reduced() ? ' mp-fade-in' : ''}`} aria-pressed={selected === i}
      onClick={() => { setSelected(selected === i ? null : i); setChecked(false); }}>{it.text}</button>;
  };
  const check = () => {
    if (b.items.some((_: B, i: number) => placed[i] === undefined)) { setFb({ tone: 'info', html: inline(tr(`Place all ${b.items.length} cards first.`, `Plaats eerst alle ${b.items.length} kaarten.`)) }); return; }
    const right = b.items.filter((it: B, i: number) => String(placed[i]) === String(it.cat)).length;
    setChecked(true);
    if (right === b.items.length) { setFb({ tone: 'ok', title: tr('All correct', 'Alles goed'), html: inline(b.why || tr('Every card is in the right box.', 'Elke kaart staat in de juiste categorie.')) }); markDone(); }
    else setFb({ tone: 'err', title: tr(`${right} of ${b.items.length} correct`, `${right} van ${b.items.length} goed`), html: inline(tr('Move the red cards: select one and choose the other box.', 'Verplaats de rode kaarten: selecteer een kaart en kies een andere categorie.') + (b.hint ? ' ' + b.hint : '')) });
  };
  return (
    <Card tag="Sort" title={b.intro} done={done}>
      <div className="chip-row" aria-label={tr('Cards to sort', 'Kaarten om te sorteren')}>{b.items.map((_: B, i: number) => placed[i] === undefined && chip(i))}</div>
      <div className="buckets">
        {b.categories.map((name: string, ci: number) => (
          <div className="bucket" key={ci}>
            <button type="button" className="btn-secondary btn-sm" onClick={() => {
              if (selected === null) { setFb({ tone: 'info', html: tr('First select a card, then choose its box.', 'Selecteer eerst een kaart en kies daarna de categorie.') }); return; }
              setPlaced(p => ({ ...p, [selected]: ci })); setSelected(null); setFb(null); setChecked(false);
            }}>{tr('Place in:', 'Plaats in:')} {name}</button>
            <div className="chip-row">{b.items.map((_: B, i: number) => placed[i] === ci && chip(i))}</div>
          </div>
        ))}
      </div>
      <FbView fb={fb} />
      <div className="btn-row">
        <button type="button" className="btn-primary" onClick={check}>{tr('Check', 'Controleren')}</button>
        <button type="button" className="btn-secondary" onClick={() => { setPlaced({}); setSelected(null); setChecked(false); setFb(null); }}>{tr('Start over', 'Opnieuw beginnen')}</button>
      </div>
    </Card>
  );
}

function SpotErrors({ b }: { b: B }) {
  const tr = courseTranslator(useApp().course);
  const [done, markDone] = useDone(b.id);
  const [marked, setMarked] = useState<boolean[]>(() => b.lines.map(() => false));
  const [checked, setChecked] = useState(false);
  const total = b.lines.filter((l: B) => l.error).length;
  let found = 0, wrong = 0;
  b.lines.forEach((l: B, i: number) => { if (l.error && marked[i]) found++; else if (!l.error && marked[i]) wrong++; });
  const notes = b.lines.map((l: B, i: number) => (l.error ? `<li>${inline(tr('Line ', 'Regel ') + (i + 1) + ': ' + l.error)}</li>` : '')).join('');
  return (
    <Card tag="Spot the errors" title={b.intro} done={done}>
      <div>
        {b.lines.map((l: B, i: number) => {
          const cls = !checked ? '' : l.error && marked[i] ? ' is-ok' : l.error ? ' is-missed' : marked[i] ? ' is-err' : '';
          return <button key={i} type="button" className={`code-line${cls}`} aria-pressed={marked[i]} disabled={checked}
            onClick={() => setMarked(m => m.map((v, j) => (j === i ? !v : v)))}>{l.text}</button>;
        })}
      </div>
      <FbView fb={checked ? { tone: found === total && wrong === 0 ? 'ok' : 'warn', title: tr(`You found ${found} of ${total} mistake${total > 1 ? 's' : ''}${wrong ? ` (and marked ${wrong} correct line${wrong > 1 ? 's' : ''})` : ''}`, `Je vond ${found} van ${total} ${total === 1 ? 'fout' : 'fouten'}${wrong ? ` (en markeerde ${wrong} juiste ${wrong === 1 ? 'regel' : 'regels'})` : ''}`), html: `<ul style="margin:8px 0 0;padding-left:1.2em;list-style:disc">${notes}</ul>` } : null} />
      <div className="btn-row">
        <button type="button" className="btn-primary" disabled={checked} onClick={() => { setChecked(true); markDone(); }}>{tr('Check', 'Controleren')}</button>
        <button type="button" className="btn-secondary" onClick={() => { setChecked(false); setMarked(b.lines.map(() => false)); }}>{tr('Try again', 'Opnieuw proberen')}</button>
      </div>
    </Card>
  );
}

function Dilemma({ b }: { b: B }) {
  const tr = courseTranslator(useApp().course);
  const [done, markDone] = useDone(b.id);
  const [pick, setPick] = useState<number | null>(null);
  const tones: Record<string, [FbTone, string]> = { good: ['ok', tr('Good choice', 'Goede keuze')], risky: ['warn', tr('Risky', 'Risicovol')], bad: ['err', tr('Think again', 'Denk nog eens na')] };
  const o = pick === null ? null : b.options[pick];
  const t = o ? tones[o.verdict] || tones.risky : null;
  return (
    <Card tag="Dilemma" title={b.question} done={done}>
      <div className="scenario">{b.who && <div className="who">{b.who}</div>}<Inline as="div" text={b.scenario} /></div>
      <div className="opts">
        {b.options.map((x: B, i: number) => (
          <button key={i} type="button" className={`opt${pick === i ? (x.verdict === 'good' ? ' is-ok' : ' is-err') : ''}`} onClick={() => { setPick(i); markDone(); }}>
            <span className="k">{x.label}</span><Inline text={x.text} />
          </button>
        ))}
      </div>
      <FbView fb={o && t ? { tone: t[0], title: t[1], html: inline(o.outcome) } : null} />
      {o && b.advice && <Feedback tone="info" title={tr('Advice', 'Toelichting')} html={inline(b.advice)} pop={false} />}
    </Card>
  );
}

function Predict({ b }: { b: B }) {
  const tr = courseTranslator(useApp().course);
  const [done, markDone] = useDone(b.id);
  const [pick, setPick] = useState<number | null>(null);
  return (
    <Card tag="Predict" title={b.question} done={done}>
      {b.code && <pre className="code"><code>{b.code}</code></pre>}
      <div className="opts" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(80px,1fr))' }}>
        {b.options.map((x: B, i: number) => (
          <button key={i} type="button" style={{ justifyContent: 'center' }} disabled={pick !== null}
            className={`opt${pick !== null && i === b.answer ? ' is-ok' : ''}${pick === i && i !== b.answer ? ' is-err' : ''}`}
            onClick={() => { setPick(i); markDone(); }}>{String(x)}</button>
        ))}
      </div>
      <FbView fb={pick === null ? null : { tone: pick === b.answer ? 'ok' : 'err', title: pick === b.answer ? tr('You predicted it', 'Goed voorspeld') : tr('The answer is ', 'Het antwoord is ') + b.options[b.answer], html: inline(b.why) }} />
      {pick !== null && b.reveal && <div className="mp-fade-in"><KTable head={b.reveal.head} rows={b.reveal.rows} caption={tr('What the database returns', 'De uitkomst')} /></div>}
    </Card>
  );
}

function RoleTabs({ b }: { b: B }) {
  const tr = courseTranslator(useApp().course);
  const [done, markDone] = useDone(b.id);
  const [cur, setCur] = useState(0);
  const seen = useRef(new Set([0]));
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const select = (i: number, focus?: boolean) => {
    setCur(i); seen.current.add(i);
    if (focus) tabs.current[i]?.focus();
    if (seen.current.size === b.tabs.length) markDone();
  };
  const uid = 'rt-' + b.id, t = b.tabs[cur];
  return (
    <Card tag="Perspectives" title={b.title} done={done}>
      <div role="tablist" aria-label={b.label || tr('Perspectives', 'Perspectieven')} className="tabs">
        {b.tabs.map((x: B, i: number) => (
          <button key={i} ref={el => { tabs.current[i] = el; }} role="tab" type="button" className="tab" id={`${uid}-t${i}`} aria-controls={`${uid}-p`}
            aria-selected={i === cur} tabIndex={i === cur ? 0 : -1} onClick={() => select(i)}
            onKeyDown={e => {
              const n = b.tabs.length;
              if (e.key === 'ArrowRight') { e.preventDefault(); select((i + 1) % n, true); }
              if (e.key === 'ArrowLeft') { e.preventDefault(); select((i - 1 + n) % n, true); }
            }}>{x.label}</button>
        ))}
      </div>
      <div role="tabpanel" id={`${uid}-p`} aria-labelledby={`${uid}-t${cur}`} tabIndex={0} key={cur} className="mp-fade-in prose">
        <Inline as="p" text={t.text} />
        {t.points && <ul>{t.points.map((p: string, i: number) => <li key={i} dangerouslySetInnerHTML={{ __html: inline(p) }} />)}</ul>}
      </div>
    </Card>
  );
}

function Builder({ b }: { b: B }) {
  const tr = courseTranslator(useApp().course);
  const [done, markDone] = useDone(b.id);
  const order: number[] = b.shuffle || b.pieces.map((_: B, i: number) => i);
  const [line, setLine] = useState<number[]>([]);
  const [fb, setFb] = useState<Fb>(null);
  const ok = fb?.tone === 'ok';
  const toggle = (idx: number) => { setLine(l => (l.includes(idx) ? l.filter(x => x !== idx) : [...l, idx])); setFb(null); };
  return (
    <Card tag="Build it" title={b.task} done={done}>
      <div className={`drop-line chip-row${ok ? ' is-ok' : ''}`} aria-live="polite" aria-label={tr('Your answer', 'Jouw antwoord')}>
        {line.length ? line.map(idx => <button key={idx} type="button" className="chip-btn mp-fade-in" onClick={() => toggle(idx)}>{b.pieces[idx]}</button>)
          : <span className="muted small">{tr('Select the pieces below in the right order…', 'Selecteer de onderdelen hieronder in de juiste volgorde…')}</span>}
      </div>
      <div className="chip-row">{order.filter(idx => !line.includes(idx)).map(idx => <button key={idx} type="button" className="chip-btn" onClick={() => toggle(idx)}>{b.pieces[idx]}</button>)}</div>
      <FbView fb={fb} />
      <div><button type="button" className="btn-primary" onClick={() => {
        if (line.length < b.pieces.length) { setFb({ tone: 'info', html: inline(tr(`Use all ${b.pieces.length} pieces.`, `Gebruik alle ${b.pieces.length} onderdelen.`)) }); return; }
        if (line.every((v, i) => v === i)) { setFb({ tone: 'ok', title: tr('Correct', 'Goed'), html: inline(b.success || '') }); markDone(); }
        else setFb({ tone: 'err', title: tr('Not yet', 'Nog niet'), html: inline(b.hint || tr('Read it top to bottom: which piece must come first? Select a piece to put it back.', 'Lees van boven naar beneden: welk onderdeel hoort eerst? Selecteer een onderdeel om het terug te zetten.')) });
      }}>{tr('Check', 'Controleren')}</button></div>
    </Card>
  );
}

function Stepper({ b }: { b: B }) {
  const tr = courseTranslator(useApp().course);
  const [done, markDone] = useDone(b.id);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const n = b.steps.length;
  useEffect(() => { if (i === n - 1) markDone(); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!playing) return;
    if (i >= n - 1) { setPlaying(false); return; }
    const t = setTimeout(() => setI(x => x + 1), reduced() ? 3500 : 2600);
    return () => clearTimeout(t);
  }, [playing, i, n]);
  const shown = new Set<string>();
  for (let s = 0; s <= i; s++) (b.steps[s].show || []).forEach((id: string) => shown.add(id));
  const hl: string[] = b.steps[i].highlight || [];
  return (
    <Card tag="How it works" title={b.title} done={done}>
      <div className="stage" style={{ ['--cols' as string]: b.columns.length }}>
        {b.columns.map((col: B, ci: number) => (
          <div className="stage-col" key={ci}>
            <h4>{col.title}</h4>
            {col.items.filter((it: B) => !it.hidden || shown.has(it.id)).map((it: B) => (
              <div key={it.id} className={`stage-item${hl.includes(it.id) ? ' hl' : ''}${it.hidden ? ' appear' : ''}`}>{it.text}</div>
            ))}
          </div>
        ))}
      </div>
      <p className="caption" aria-live="polite" key={i}>
        {reduced() ? <Inline text={b.steps[i].caption} /> : b.steps[i].caption.split(' ').map((w: string, k: number) => (
          <span key={k}><span className="word" style={{ animationDelay: `${k * 40}ms` }} dangerouslySetInnerHTML={{ __html: inline(w) }} /> </span>
        ))}
      </p>
      <div className="btn-row">
        <button type="button" className="btn-secondary btn-sm" disabled={i === 0} onClick={() => { setPlaying(false); setI(i - 1); }}>{tr('← Back', '← Vorige')}</button>
        <button type="button" className="btn-primary btn-sm" onClick={() => { if (playing) { setPlaying(false); return; } if (i >= n - 1) setI(0); setPlaying(true); }}>{playing ? tr('Pause', 'Pauzeren') : tr('▶ Play', '▶ Afspelen')}</button>
        <button type="button" className="btn-secondary btn-sm" disabled={i === n - 1} onClick={() => { setPlaying(false); setI(i + 1); }}>{tr('Next →', 'Volgende →')}</button>
        <span className="muted small">{tr(`Step ${i + 1} of ${n}`, `Stap ${i + 1} van ${n}`)}</span>
      </div>
    </Card>
  );
}

const ThenNow = ({ b }: { b: B }) => (
  <div className="then-now">
    {[b.then, null, b.now].map((s: B, i) => s === null ? <div key={i} className="arrow" aria-hidden="true">→</div> : (
      <div key={i} className="card" style={i === 2 ? { borderColor: 'var(--primary)' } : undefined}>
        <h4 style={{ marginBottom: 'var(--space-2)' }}>{s.title}</h4>
        <ul className="ticks">{s.items.map((x: string, j: number) => <li key={j}><span dangerouslySetInnerHTML={{ __html: inline(x) }} /></li>)}</ul>
      </div>
    ))}
  </div>
);

const Callout = ({ b }: { b: B }) => <Feedback tone={b.tone === 'warning' ? 'warn' : 'info'} title={b.title} html={inline(b.text)} pop={false} />;

const BLOCKS: Record<string, (p: { b: B }) => ReactNode> = {
  mc: Mc, 'flip-cards': FlipCards, sort: Sort, 'spot-errors': SpotErrors, dilemma: Dilemma, predict: Predict,
  'role-tabs': RoleTabs, builder: Builder, stepper: Stepper, 'then-now': ThenNow, callout: Callout,
  table: ({ b }) => <KTable head={b.head} rows={b.rows} caption={b.caption} />,
};

export function KitBlock({ id }: { id: string }) {
  const { course } = useApp();
  const t = courseTranslator(course);
  const b = course.kit?.[id];
  if (b?.type === 'practice') {
    const question = course.practice?.find(q => q.id === b.questionId);
    return question ? <PracticeCard question={question} blockId={b.id} />
      : <Feedback tone="warn" pop={false}>{t('This practice question could not be loaded.', 'Deze oefenvraag kon niet worden geladen.')}</Feedback>;
  }
  const C = b && BLOCKS[b.type];
  if (!C) return null; // unknown blocks are dropped, as in the original
  return <C b={b} />;
}
