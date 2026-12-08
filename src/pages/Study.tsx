import { useMemo, useState, useEffect, useRef } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, Check, ChevronLeft, Clock, FileText, GraduationCap, ListChecks, Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import { Banners } from '@/components/Banners';
import { PracticeCard } from '@/components/Practice';
import { Reveal } from '@/components/ui';
import { nextStudyActivity, moduleProgress } from '@/lib/course-progress';
import { reviewQueue, studyConcepts, type PracticeAttempt, type PracticeQuestion } from '@/lib/study';
import { useApp } from '@/state/app';

const date = (value: string | number) => new Date(value).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
const dueDate = (value: number) => {
  const day = new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: 'numeric', day: 'numeric' });
  return day.format(value) === day.format(Date.now())
    ? `vandaag om ${new Date(value).toLocaleTimeString('nl-NL', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit' })}`
    : date(value);
};
const completed = (lessons: Record<string, boolean>) => Object.keys(lessons).filter(id => lessons[id]);

function useStudyEvidence() {
  const { course, P } = useApp();
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(timer); }, []);
  return useMemo(() => {
    // The timer invalidates the queue; a new answer needs the current clock immediately.
    const options = { now: Date.now(), completedLessonIds: completed(P.lessons) };
    return {
      concepts: studyConcepts(course.practice ?? [], P.practice, options),
      due: reviewQueue(course.practice ?? [], P.practice, options),
    };
  }, [course.practice, P.practice, P.lessons, now]);
}

function StudyHeading({ eyebrow, title, lead }: { eyebrow: string; title: string; lead: string }) {
  return (
    <header className="hero study-heading">
      <a className="crumb" href="#home"><ChevronLeft size={16} aria-hidden="true" />Mijn Wft Basis</a>
      <div className="mp-eyebrow">{eyebrow}</div>
      <h1 tabIndex={-1}>{title}</h1>
      <p className="lead">{lead}</p>
    </header>
  );
}

export function StudyHome() {
  const { course, P } = useApp();
  const plan = course.study!;
  const { concepts, due } = useStudyEvidence();
  const lessons = course.modules.flatMap(m => m.lessons);
  const read = lessons.filter(l => P.lessons[l.id]).length;
  const independent = concepts.filter(c => c.independentCorrect > 0).length;
  const retained = concepts.filter(c => c.status === 'retained').length;
  const next = nextStudyActivity(course, P);
  const started = read > 0 || !!P.last || concepts.some(c => c.latestAt !== null);
  const nextTitle = next.kind === 'lesson' ? next.lesson.title : next.kind === 'checkpoint' ? `Moduletoets: ${next.mod.title}` : 'Maak de kennis van jou';
  const nextLead = next.kind === 'lesson' ? next.lesson.goal : next.kind === 'checkpoint' ? 'Verbind wat je hebt geleerd in een oefenquiz en een klantcasus. Gebruik de feedback om te kiezen wat je nog wilt herhalen.' : 'De beschikbare lessen en moduletoetsen zijn afgerond. Gebruik andere voorbeelden om te ontdekken wat je zelfstandig blijft onthouden.';
  const nextLabel = next.kind === 'lesson' ? (started ? 'Verder leren' : 'Start de eerste les') : next.kind === 'checkpoint' ? 'Naar de moduletoets' : 'Naar herhalen';
  const future = concepts.flatMap(c => c.dueAt !== null && c.dueAt > Date.now() ? [c.dueAt] : []);
  const nextDue = future.length ? Math.min(...future) : null;

  return (
    <>
      <header className="hero study-hero">
        <div className="study-hero-copy">
          <div className="mp-eyebrow"><span className="study-dot" />Wft Basis · jouw leerwerkplek</div>
          <h1 tabIndex={-1}>Van klantvraag<br /><span>naar vakkennis.</span></h1>
          <p className="lead">Leer met herkenbare situaties. Maak een keuze, ontdek het waarom en gebruik het opnieuw.</p>
          <div className="hero-meta">
            <span className="mp-chip"><Clock size={14} aria-hidden="true" />{plan.dailyMinutes} minuten per dag</span>
            <span className="mp-chip" data-tone="muted">{lessons.length} lessen beschikbaar</span>
          </div>
          <a className="study-text-link" href="#roadmap">Bekijk de volledige leerroute <ArrowUpRight size={16} aria-hidden="true" /></a>
        </div>
        <div className="study-desk" aria-label="Zo werkt een klantdossier">
          <div className="study-desk-top"><span className="study-paper-tag">Klantdossier</span><span className="study-desk-number">01</span></div>
          <div className="study-customer"><span className="study-avatar" aria-hidden="true">S</span><div><strong>Sam</strong><span>Een vraag over spaargeld</span></div></div>
          <blockquote>“Twee banknamen.<br />Is mijn geld dan ook twee keer beschermd?”</blockquote>
          <div className="study-desk-rule" />
          <ol className="study-case-steps"><li><span>1</span>Bekijk de situatie</li><li><span>2</span>Onderzoek wat telt</li><li><span>3</span>Leg je keuze uit</li></ol>
          <div className="study-desk-note"><ShieldCheck size={16} aria-hidden="true" />Oefenen met fictieve klanten</div>
        </div>
      </header>

      <Banners />
      <div className="study-release-note"><BookOpen size={19} aria-hidden="true" /><p><strong>Je kunt nu {course.modules.length} van de {plan.plannedModules} modules volgen.</strong> De cursus is in opbouw. De overige {plan.plannedModules - course.modules.length} modules en volledige proefexamens staan op de leerroute.</p></div>

      <section className="study-today section" aria-labelledby="today-heading">
        <div className="study-section-title"><div><div className="mp-eyebrow">Een haalbare volgende stap</div><h2 id="today-heading">Vandaag aan de slag</h2></div><span className="mp-chip" data-tone="muted">Jouw tempo</span></div>
        <div className="study-today-grid">
          <Reveal className="card study-next-card">
            <div className="study-card-label"><BookOpen size={18} aria-hidden="true" />{next.kind === 'review' ? 'Blijf oefenen' : next.kind === 'checkpoint' ? 'Breng de module samen' : started ? 'Ga verder met je les' : 'Begin bij de klant'}</div>
            <h3>{nextTitle}</h3>
            <p>{nextLead}</p>
            <div className="study-next-foot"><span className="muted small">{next.kind === 'lesson' ? `Les ${next.lesson.num} · ongeveer ${next.lesson.minutes} minuten` : next.kind === 'checkpoint' ? `Module ${next.mod.num} · quiz en klantcasus` : 'Oefenen en terughalen'}</span><a className="btn-primary" href={'#' + next.hash}>{nextLabel}<ArrowRight size={16} aria-hidden="true" /></a></div>
          </Reveal>
          <Reveal className="card study-review-card" delay={70}>
            <div className="study-card-label"><RefreshCw size={18} aria-hidden="true" />Even terughalen</div>
            <div className="study-review-number">{due.length}<span>{due.length === 1 ? 'onderwerp klaar' : 'onderwerpen klaar'}</span></div>
            <p>{due.length ? 'Een korte sessie met andere voorbeelden van eerder behandelde onderwerpen.' : nextDue ? `Je volgende herhaling staat klaar vanaf ${dueDate(nextDue)}.` : 'Na je eerste les komen hier herhaalvragen. Je antwoorden bepalen wat later terugkomt.'}</p>
            <a className="btn-secondary" href="#review">{due.length ? 'Start een korte herhaling' : 'Bekijk je herhalingen'}<ArrowRight size={16} aria-hidden="true" /></a>
          </Reveal>
        </div>
      </section>

      <section className="section" aria-labelledby="evidence-heading">
        <div className="study-section-title"><div><div className="mp-eyebrow">Drie verschillende stappen</div><h2 id="evidence-heading">Wat blijft er hangen?</h2></div></div>
        <div className="study-evidence-grid">
          <div className="card study-evidence"><span className="study-evidence-index">01</span><strong>{read}<small> / {lessons.length}</small></strong><h3>Lessen gelezen</h3><p>Je hebt de uitleg doorgenomen en de les afgevinkt.</p></div>
          <div className="card study-evidence"><span className="study-evidence-index">02</span><strong>{independent}<small> / {concepts.length}</small></strong><h3>Zelfstandig goed</h3><p>Onderwerpen met minstens één goed antwoord zonder hulp.</p></div>
          <div className="card study-evidence"><span className="study-evidence-index">03</span><strong>{retained}<small> / {concepts.length}</small></strong><h3>Later onthouden</h3><p>Goed bij verschillende voorbeelden op verschillende dagen.</p></div>
        </div>
        <p className="small muted study-evidence-note">Dit gaat over de beschikbare leerstof. Het is geen voorspelling van je examenuitslag. Een bekeken antwoord telt niet als zelfstandig bewijs.</p>
      </section>

      <section className="section" aria-labelledby="available-heading">
        <div className="study-section-title"><div><div className="mp-eyebrow">Stap voor stap verder</div><h2 id="available-heading">Jouw beschikbare modules</h2></div><a className="study-text-link" href="#roadmap">Alle {plan.plannedModules} modules <ArrowRight size={16} aria-hidden="true" /></a></div>
        <div className="mod-grid study-available-grid">
          {course.modules.map((m, i) => {
            const progress = moduleProgress(course, P, m);
            return <Reveal key={m.id} delay={i * 70}><a className="card module-card mod-card study-module-card" href={'#' + m.id}>
              <div className="top"><span className="lesson-num">{m.num}</span><span className="mp-chip" data-tone="muted">Beschikbaar</span></div>
              <h3>{m.title}</h3><p>{m.summary}</p>
              <div className="study-module-meta"><span>{m.lessons.length} lessen</span><span>{m.hours.toLocaleString('nl-NL')} uur met oefenen</span></div>
              <div className="foot"><div className="progress-bar" aria-hidden="true"><div className="progress-bar-fill" style={{ width: progress.pct + '%' }} /></div><span>{progress.pct}% activiteiten</span><ArrowRight size={16} aria-hidden="true" /></div>
            </a></Reveal>;
          })}
        </div>
      </section>

      <section className="study-bottom-grid section" aria-label="Handige informatie">
        <a className="card study-info-link" href="#exam"><GraduationCap size={24} aria-hidden="true" /><div><h3>Wat vraagt het examen?</h3><p>De opbouw, puntentelling en de volgende stappen in je voorbereiding.</p></div><ArrowUpRight size={18} aria-hidden="true" /></a>
        <a className="card study-info-link" href="#sources"><FileText size={24} aria-hidden="true" /><div><h3>Waar komt de uitleg vandaan?</h3><p>Bronnen, examenversie en wat deze eerste cursusversie al behandelt.</p></div><ArrowUpRight size={18} aria-hidden="true" /></a>
      </section>
    </>
  );
}

export function ReviewPage() {
  const { course, P } = useApp();
  const { concepts, due } = useStudyEvidence();
  const [session, setSession] = useState<PracticeQuestion[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, PracticeAttempt>>({});
  const [sessionNumber, setSessionNumber] = useState(0);
  const finished = session !== null && index >= session.length;
  const current = session?.[index];
  const sessionHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (session !== null) {
      sessionHeading.current?.focus({ preventScroll: true });
      sessionHeading.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [session, index]);
  const start = () => {
    // Keep this selection stable while feedback changes the saved review schedule.
    setSession(due.slice(0, 8).map(item => item.question));
    setAnswers({}); setIndex(0); setSessionNumber(n => n + 1);
  };
  const firstTryCorrect = Object.values(answers).filter(a => a.correct && !a.assisted).length;
  const next = nextStudyActivity(course, P);
  const continueHash = next.kind === 'review' ? 'roadmap' : next.hash;
  const continueLabel = next.kind === 'checkpoint' ? 'Naar de moduletoets' : next.kind === 'review' ? 'Bekijk de leerroute' : 'Verder met een les';
  return (
    <>
      <StudyHeading eyebrow="Kennis terughalen" title="Even herhalen" lead="Andere voorbeelden, dezelfde belangrijke ideeën. Geef eerst zelf antwoord; daarna krijg je de uitleg." />
      <Banners />
      {session === null && <div className="card study-session-intro">
        <RefreshCw size={30} aria-hidden="true" /><h2>{due.length ? `${due.length} onderwerpen klaar om te herhalen` : 'Je bent bij voor nu'}</h2>
        <p>{due.length ? `Deze sessie bevat ${Math.min(8, due.length)} vragen. Je krijgt de uitleg na iedere vraag en gaat zelf door naar de volgende.` : 'Herhalingen verschijnen na een gelezen les of een oefenpoging. Daarna plannen we ze met tussenpozen opnieuw.'}</p>
        <div className="btn-row">{due.length > 0 && <button className="btn-primary" type="button" onClick={start}>Start herhaling <ArrowRight size={16} aria-hidden="true" /></button>}<a className="btn-secondary" href={'#' + continueHash}>{continueLabel}</a></div>
      </div>}
      {current && session && <section className="study-session" aria-label="Herhaalsessie">
        <div className="study-session-head"><h2 className="study-session-label" ref={sessionHeading} tabIndex={-1}>Vraag {index + 1} van {session.length}</h2><span className="muted small">Eerst zelf proberen</span></div>
        <div className="progress-bar" aria-label={`Voortgang: ${index} van ${session.length} vragen`}><div className="progress-bar-fill" style={{ width: 100 * index / session.length + '%' }} /></div>
        <PracticeCard key={`${sessionNumber}:${current.id}`} question={current} mode="review" onAnswered={attempt => setAnswers(prev => prev[current.id] ? prev : { ...prev, [current.id]: attempt })} />
        <div className="study-session-actions"><a className="btn-ghost" href="#home">Stoppen en later verder</a><button type="button" className="btn-primary" disabled={!answers[current.id]} onClick={() => setIndex(i => i + 1)}>{index + 1 === session.length ? 'Bekijk je sessie' : 'Volgende vraag'}<ArrowRight size={16} aria-hidden="true" /></button></div>
      </section>}
      {finished && <div className="card study-session-intro" role="status">
        <Check size={32} aria-hidden="true" /><h2 ref={sessionHeading} tabIndex={-1}>Goed dat je het hebt teruggehaald</h2>
        <p>{firstTryCorrect} van de {session!.length} vragen waren bij de eerste poging goed zonder hulp. Je antwoorden zijn toegevoegd aan je voortgang.</p>
        <p className="muted">Lastige onderwerpen komen eerder terug. Een goed antwoord vandaag is een stap; een later, ander voorbeeld laat zien wat je hebt onthouden.</p>
        <div className="btn-row"><a className="btn-primary" href="#home">Terug naar mijn leerwerkplek</a><a className="btn-secondary" href={'#' + continueHash}>{continueLabel}</a></div>
      </div>}
      <section className="section" aria-labelledby="review-method"><h2 id="review-method">Zo kiezen we je herhalingen</h2>
        <div className="prose"><p>We gebruiken alleen onderwerpen die je al hebt gelezen of geprobeerd. Nieuwe voorbeelden hebben voorrang. Een eerste herhaling volgt meestal na een dag; bij succes wordt de tussenpoos langer. Na een fout in een herhaalsessie komt het onderwerp eerder terug.</p>
          <p>Een hint, een bekeken antwoord of een directe herkansing telt als oefenen met hulp. Voor <strong>later onthouden</strong> zoeken we zelfstandige goede antwoorden bij verschillende voorbeelden op verschillende dagen. Een recente fout maakt duidelijk dat het onderwerp opnieuw aandacht verdient.</p></div>
        <p className="small muted">{concepts.filter(c => c.independentCorrect > 0).length} onderwerpen zelfstandig goed beantwoord. Dit is leerinformatie over deze cursusversie, geen examengarantie.</p>
      </section>
    </>
  );
}

export function StudyRoadmapPage() {
  const { course } = useApp();
  const plan = course.study!;
  return <>
    <StudyHeading eyebrow="Het hele programma" title="Jouw leerroute" lead={`Een startplanning van ${plan.weeks} weken, met ongeveer ${plan.dailyMinutes} minuten per dag. Je tempo en oefenresultaten bepalen hoeveel tijd je nodig hebt.`} />
    <div className="study-release-note"><BookOpen size={19} aria-hidden="true" /><p><strong>{course.modules.length} van de {plan.plannedModules} modules zijn beschikbaar.</strong> De geplande modules zijn nog geen lessen. Je voortgang en herhalingen gaan uitsluitend over de beschikbare inhoud.</p></div>
    <ol className="study-roadmap">
      {plan.roadmap.map(item => <li key={item.num} className="card study-roadmap-item" data-state={item.status}>
        <span className="study-roadmap-number">{item.num.padStart(2, '0')}</span><div><span className="mp-chip" data-tone={item.status === 'available' ? 'ok' : 'muted'}>{item.status === 'available' ? 'Beschikbaar' : 'Gepland'}</span><h2>{item.title}</h2><p>{item.summary}</p></div>
        {item.status === 'available' && item.moduleId ? <a className="btn-secondary" href={'#' + item.moduleId} aria-label={`Open module ${item.num}: ${item.title}`}>Open module <ArrowRight size={15} aria-hidden="true" /></a> : <Lock size={18} aria-label="Nog niet beschikbaar" />}
      </li>)}
    </ol>
    <section className="section"><h2>Een uur dat voor je werkt</h2><div className="study-hour-grid">
      {[['10', 'Terughalen', 'Eerdere onderwerpen zonder spieken.'], ['20', 'Begrijpen', 'Nieuwe uitleg en uitgewerkte voorbeelden.'], ['20', 'Toepassen', 'Een klantvraag, berekening of keuze.'], ['10', 'Controleren', 'Vragen zonder hulp en fouten begrijpen.']].map(([minutes, title, description]) => <div className="card" key={title}><span className="study-hour-number">{minutes}<small> min</small></span><h3>{title}</h3><p>{description}</p></div>)}
    </div><p className="muted small">Dit is een richtlijn. Een rekenles kan meer oefentijd vragen. Een volledig proefexamen vraagt later één ononderbroken blok van twee uur.</p></section>
  </>;
}

export function StudySourcesPage() {
  const { course } = useApp();
  const plan = course.study!;
  return <>
    <StudyHeading eyebrow="Controleerbare uitleg" title="Bronnen en leerstof" lead="Bij iedere les en oefenvraag kun je terugvinden waarop de uitleg is gebaseerd. De situaties en vragen zijn voor deze cursus geschreven." />
    <div className="card study-source-profile"><ShieldCheck size={25} aria-hidden="true" /><div><h2>Examenprofiel {plan.exam.profile}</h2><p>Uitgangspunt: examens vanaf {date(plan.exam.validFrom)}, met wet- en regelgeving op {date(plan.exam.lawReferenceDate)}. Bij een latere examenperiode moet de leerstof opnieuw worden gecontroleerd.</p></div></div>
    <section className="section"><h2>Wat deze versie behandelt</h2><div className="prose"><p>Er zijn {course.modules.length} modules met {course.modules.reduce((n, m) => n + m.lessons.length, 0)} lessen beschikbaar:</p><ul>{course.modules.map(m => <li key={m.id}><a href={'#' + m.id}>{m.title}</a></li>)}</ul><p>Het ontbrekende hoofdstuk over professioneel gedrag en aanvullende doelen zijn uitgewerkt met officiële bronnen. Regels en bedragen zijn gecontroleerd voor de gekozen examenperiode.</p><p>De resterende modules en volledige proefexamens staan op de leerroute. De beschikbare lessen vormen nog geen volledige voorbereiding op Wft Basis.</p></div><a className="study-text-link" href="#roadmap">Bekijk de dekking per module <ArrowRight size={16} aria-hidden="true" /></a></section>
    <section className="section" aria-labelledby="sources-heading"><h2 id="sources-heading">Bronnen bij de lessen</h2><ul className="study-sources">
      {Object.entries(course.sources ?? {}).map(([id, source]) => <li className="card" key={id}><div><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title}<ArrowUpRight size={15} aria-hidden="true" /></a>{source.section && <p>{source.section}</p>}{source.checkedAt && <p className="small muted">Gecontroleerd op {date(source.checkedAt)}{source.referenceDate ? ` · referentie ${date(source.referenceDate)}` : ''}</p>}</div></li>)}
    </ul></section>
  </>;
}

export function StudyExamPage() {
  const { course } = useApp();
  const exam = course.study!.exam;
  return <>
    <StudyHeading eyebrow="Weten waar je naartoe werkt" title="Je Wft Basis-examen" lead="Oefen kennis, berekeningen en professioneel handelen. Het officiële examen vraagt dat je ze zelfstandig kunt gebruiken." />
    <div className="study-exam-stats"><div className="card"><strong>{exam.questions}</strong><span>vragen</span></div><div className="card"><strong>{exam.minutes}</strong><span>minuten</span></div><div className="card"><strong>{exam.points}</strong><span>punten</span></div><div className="card"><strong>{exam.passPercent}%</strong><span>van de punten nodig</span></div></div>
    <section className="section"><h2>De punten zijn verschillend verdeeld</h2><div className="result"><table><caption className="sr-only">Examen Basis vanaf 1 april 2026</caption><thead><tr><th scope="col">Onderdeel</th><th scope="col">Vragen</th><th scope="col">Punten</th></tr></thead><tbody><tr><th scope="row">Kennis en begrip</th><td>21</td><td>21</td></tr><tr><th scope="row">Professioneel gedrag</th><td>2</td><td>4</td></tr><tr><th scope="row">Vaardigheden en competenties</th><td>19</td><td>38</td></tr></tbody></table></div><p className="muted">Een percentage goede antwoorden is niet hetzelfde als een percentage punten. Bij sommige vraagvormen is een deels goed antwoord ook punten waard.</p><a className="study-text-link" href="https://cdfd.nl/initieel-examen-basis/" target="_blank" rel="noopener noreferrer">Bekijk de officiële exameninformatie <ArrowUpRight size={16} aria-hidden="true" /></a></section>
    <div className="card study-exam-planned"><GraduationCap size={30} aria-hidden="true" /><div><span className="mp-chip" data-tone="muted">Gepland</span><h2>Volledige proefexamens volgen later</h2><p>Je kunt nu {course.modules.length} modules, hun moduletoetsen en herhaalvragen gebruiken. De volledige leerstof en gewogen proefexamens zijn nog niet beschikbaar. Daarom geeft deze versie geen oordeel dat je klaar bent voor het examen.</p><p>Een Coursify-oefening of moduletoets levert geen officieel Wft-certificaat op. Daarvoor leg je het examen af bij een erkend exameninstituut.</p><a className="btn-secondary" href="#roadmap">Bekijk de leerroute <ListChecks size={16} aria-hidden="true" /></a></div></div>
  </>;
}
