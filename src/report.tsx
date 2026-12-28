import knowledge from '../data/sorting-knowledge.json';
import samples from '../data/seed-projects.json';
import { departmentLabel, citizenUnassignedReason, privateUnassignedReason, projectProgress, RepairBridge, reportNextStep, reportStatusLabel } from './project-ui';
import { Link } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { locate, type Pin } from '../supabase/functions/_shared/location';
import { backend, type ConfirmedReport } from './backend';
import { findAgency, type OwnershipResult } from './domain/ownership';
import { useDemo } from './frame';
import { delhiPin, LocationPicker } from './location-picker';
import { PhotoPicker, usePhotoUpload } from './photos';
import { decideReportIntake, hasReportWords, nextReportQuestion, reconcileReportSuggestion, reportIntake,
  type IntakeAnswers, type ReportQuestion } from './report-intake';
import type { ReportSuggestion } from './report-sort';
import { RemoteError, useCommand } from './remote';
import { problemName } from './suggest';

const aiSortingEnabled = import.meta.env.VITE_REPORT_CHAT_ENABLED === 'true';

const areas = [['NDMC', 'NDMC'], ['Delhi Cantonment Board', 'Delhi Cantonment Board'], ['DDA', 'DDA'],
  ['I&FC', 'I&FC (large open drains)'], ['NHAI', 'NHAI'], ['DSIIDC', 'DSIIDC'], ['DUSIB', 'DUSIB']];
type Stage = 'text' | 'questions' | 'understood' | 'location' | 'pin' | 'summary' | 'result';

export function Routing({ routing, problemType, sortedByAi = false }: {
  routing: OwnershipResult; problemType?: string; sortedByAi?: boolean;
}) {
  const sent = routing.disposition === 'offer' || routing.disposition === 'offer_unconfirmed';
  return <div className="card">
    {problemType ? <h3>{problemName(problemType)}</h3> : <h2>Routing result</h2>}
    {sortedByAi && <p className="small muted">{sent ? 'Sorted by AI, sent by fixed rules'
      : 'Sorted by AI. Fixed rules determine the next step.'}</p>}
    {routing.disposition === 'outside_coverage' ? <p>This location or asset is outside this Delhi demo. No agency was assigned.</p>
      : routing.disposition === 'not_handled' ? <p>{knowledge.notHandledMessage}</p>
      : routing.agencies.length === 0 && routing.disposition !== 'site_check' ? <p>There isn’t enough information to assign an agency. Your report is saved.</p>
        : routing.agencies.length > 0 && <>
          {!sent && <p>Possible agencies</p>}
          <ul>{routing.agencies.map(item => <li key={item.agency}>{item.agency} · {departmentLabel(item.subDepartment)}</li>)}</ul>
        </>}
    {routing.disposition === 'site_check' && <p>The Inspector will check the site before an agency is assigned.</p>}
    {routing.disposition === 'offer_unconfirmed' && <p>Offered with ownership unconfirmed.</p>}
    {routing.confidence && <p>Confidence · <strong>{routing.confidence}</strong></p>}
    {routing.disposition !== 'not_handled' && <p>{routing.reason}</p>}
    <ul>{routing.rules.flatMap(rule => rule.sources.length ? rule.sources.map((source, index) =>
      <li key={rule.id + source}>{source.startsWith('https://')
        ? <a className="target-link" href={source} target="_blank" rel="noreferrer">{rule.sourceDetails?.[index]?.title ?? ('Source for ' + rule.id + (index ? ' (' + (index + 1) + ')' : ''))}</a>
        : source}{rule.strength === 'unverified' && ' · ownership unverified'}</li>)
      : [<li key={rule.id}>{rule.id} · ownership unverified</li>])}</ul>
  </div>;
}

export function Report() {
  const { day } = useDemo();
  const [stage, setStage] = useState<Stage>('text');
  const [text, setText] = useState(() => sessionStorage.getItem('citysetu-report-draft') ?? '');
  const [suggestion, setSuggestion] = useState<ReportSuggestion | null>(null);
  const [answers, setAnswers] = useState<IntakeAnswers>({});
  const [answerHistory, setAnswerHistory] = useState<string[]>([]);
  const [rejected, setRejected] = useState(0);
  const [summaryConfirmed, setSummaryConfirmed] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const sorting = useRef(false);
  const [pin, setPin] = useState<Pin | null>(null);
  const [area, setArea] = useState('');
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState<Awaited<ReturnType<typeof backend.create>>>();
  const [sampleType, setSampleType] = useState<string>();
  const upload = usePhotoUpload();
  const submit = useCommand<Awaited<ReturnType<typeof backend.create>>>();
  const step = useRef<HTMLDivElement>(null);
  const visitedStep = useRef(false);
  useEffect(() => {
    if (stage !== 'text' || visitedStep.current) step.current?.focus();
  }, [stage, answers]);

  const intake = reportIntake(text, suggestion, answers, rejected);
  const question = nextReportQuestion(intake);
  const type = sampleType ?? intake.type;
  const coverage = locate(pin, true).coverage;
  const clues = { ...intake.facts, problem_type: type ?? 'something_else', area, coverage, follow_up: {} };
  const routing = findAgency({ ...clues, rulesVersion: 2 });
  const confirmation = { answers, rejected, summaryConfirmed };
  const decision = decideReportIntake({ ...intake, type }, confirmation);
  const check = routing.disposition !== 'outside_coverage' && decision.kind === 'inspect';
  const unassignedReason = privateUnassignedReason(type, Boolean(pin), routing.disposition === 'outside_coverage');
  const showUnassignedReason = !pin || routing.disposition === 'outside_coverage' || Boolean(type && Object.hasOwn(knowledge.notHandled, type));
  const missing = check ? [!hasReportWords(text) && 'Describe what you see in at least two words.',
    (coverage !== 'inside' || !pin) && 'Confirm a pin inside Delhi.',
    !photo && 'Attach a photo of the problem.'].filter(Boolean) : [];
  const questionStep = stage === 'questions' && question;
  const understand = stage === 'understood' || (stage === 'questions' && !question);
  const sentence = intake.pair ? 'There are two parts to the problem: '
    + intake.pair.map(part => problemName(part).toLowerCase()).join(' and ') + '.'
    : type ? 'Your report describes ' + problemName(type).toLowerCase() + '.'
      : 'We need a site check to tell what is wrong.';

  function updateDraft(words: string) {
    setText(words);
    sessionStorage.setItem('citysetu-report-draft', words);
  }

  function begin(result: ReportSuggestion | null) {
    visitedStep.current = true;
    setSampleType(undefined);
    setSuggestion(reconcileReportSuggestion(text, result));
    setAnswers({});
    setAnswerHistory([]);
    setRejected(0);
    setSummaryConfirmed(false);
    setStage('questions');
    submit.clear();
  }

  async function continueReport() {
    if (sorting.current || !text.trim()) return;
    if (!aiSortingEnabled || navigator.onLine === false) { begin(null); return; }
    sorting.current = true;
    setSuggesting(true);
    try {
      begin(await backend.sortReport(text));
    } finally {
      sorting.current = false;
      setSuggesting(false);
    }
  }

  function goBack() {
    const last = answerHistory.at(-1);
    if (!last) { setStage('text'); return; }
    setAnswers(previous => Object.fromEntries(Object.entries(previous).filter(([id]) => id !== last)));
    setAnswerHistory(previous => previous.slice(0, -1));
    setStage('questions');
  }

  function rejectSummary() {
    const next = rejected + 1;
    setRejected(next);
    setSuggestion(null);
    setAnswers({});
    setAnswerHistory([]);
    setSummaryConfirmed(false);
    setStage(next >= 2 ? 'location' : 'questions');
  }

  function locateReport(next: Pin | null) {
    setPin(next);
    submit.clear();
    setStage(!next && !check ? 'pin' : 'summary');
  }

  function sample() {
    const openingStory = samples[0];
    setSuggestion(null);
    setAnswers({});
    setAnswerHistory([]);
    setRejected(0);
    setSampleType(openingStory.problem_type);
    setSummaryConfirmed(true);
    updateDraft(openingStory.citizen_words ?? '');
    setPin(delhiPin);
    setArea('');
    setPhoto(null);
    submit.clear();
    setStage('summary');
  }

  function confirm() {
    if (missing.length) return;
    const report: ConfirmedReport = {
      ...clues, problem_type: clues.problem_type, text, pin,
      ...(sampleType ? { road_type: samples[0].road_type } : {}),
      pinConfirmed: Boolean(pin), intake: sampleType ? undefined : { ...confirmation, inspectRequested: check },
    };
    void submit.run(async id => {
      if (photo) report.photoPath = await upload(photo);
      return backend.create(id, day, report);
    }, response => {
      sessionStorage.removeItem('citysetu-report-draft');
      setReceipt(response);
      setStage('result');
    });
  }

  const stageIndex = stage === 'text' ? 0 : stage === 'questions' || stage === 'understood' ? 1
    : stage === 'location' || stage === 'pin' ? 2 : 3;
  const steps = ['Describe', 'Check details', 'Place pin', 'Review'];
  const saved = stage === 'result' && receipt ? receipt.view : null;

  return <section className={stageIndex > 0 && !saved ? "stack report-page intake-detail" : "stack report-page"}>
    <h1>{saved ? 'Report saved' : 'Report'}</h1>
    {stage !== 'result' && <ol className="report-trail" aria-label="Report steps">
      {steps.map((label, index) => <li key={label} aria-current={index === stageIndex ? 'step' : undefined}
        className={index < stageIndex ? 'complete' : undefined}>{label}</li>)}
    </ol>}
    <div className={stage === 'result' ? 'stack report-step' : 'stack report-step card'} ref={step} tabIndex={-1}>
      {stage === 'text' && <form className="stack" onSubmit={event => {
        event.preventDefault();
        void continueReport();
      }}>
        <label htmlFor="report-text"><span className="question-title">What is wrong?</span></label>
        <p id="report-hint">Use simple words to explain your problem.</p>
        <textarea id="report-text" aria-describedby="report-hint" rows={4} maxLength={4000} required value={text} disabled={suggesting}
          onChange={event => updateDraft(event.target.value)} />
        <div className="actions">
          <button type="submit" disabled={!text.trim() || suggesting}>
            {suggesting ? 'Reading your report…' : 'Continue'}
          </button>
          <button type="button" className="quiet" disabled={suggesting} onClick={sample}>Try a sample report</button>
        </div>
      </form>}
      {questionStep && <QuickQuestion question={questionStep} onBack={goBack} onAnswer={value => {
        setAnswers(previous => ({ ...previous, [questionStep.id]: value }));
        setAnswerHistory(previous => [...previous, questionStep.id]);
      }} />}
      {understand && <>
        <h2>What we understood</h2>
        <p>{sentence}</p>
        {intake.suggestedByAi && <p className="small muted">Suggested by AI</p>}
        <div className="actions">
          <button type="button" onClick={() => { setSummaryConfirmed(true); setStage('location'); }}>Yes, that is right</button>
          <button type="button" className="quiet" onClick={rejectSummary}>No, that is not it</button>
          <button type="button" className="quiet" onClick={goBack}>Back</button>
        </div>
      </>}
      {stage === 'location' && <>
        <LocationPicker initial={pin} onConfirm={locateReport} />
        <details>
          <summary>Known area or asset operator (optional)</summary>
          <label>Known area or asset operator<select value={area} onChange={event => setArea(event.target.value)}>
            <option value="">I’m not sure</option>
            {areas.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select></label>
        </details>
        <button type="button" className="quiet" onClick={() => setStage(rejected < 2 ? 'understood' : 'text')}>Back</button>
      </>}
      {stage === 'pin' && <>
        <h2>Is the pin inside Delhi?</h2>
        <button type="button" onClick={() => setStage('location')}>Set a pin</button>
        <button type="button" className="quiet" onClick={() => setStage('summary')}>I'm not sure</button>
      </>}
      {stage === 'summary' && <>
        <h2>Confirm your report</h2>
        <article className="card review-words">
          <p>{intake.words || text}</p>
          <p>{pin ? 'Pin · ' + Number(pin.lat.toFixed(6)) + ', ' + Number(pin.lon.toFixed(6)) : 'No location pin'}</p>
          {area && <p>{area}</p>}
        </article>
        {showUnassignedReason && <p>{unassignedReason}</p>}
        <fieldset disabled={submit.busy}>
          <legend>Attach a photo</legend>
          <PhotoPicker label={check ? 'Photo (required)' : 'Photo (optional)'} value={photo} onChange={value => { setPhoto(value); submit.clear(); }} onBusy={setProcessing} />
        </fieldset>
        {missing.length > 0 && <ul>{missing.map(item => <li key={String(item)}>{item}</li>)}</ul>}
        <RemoteError error={submit.error} />
        {!showUnassignedReason && <p className="small">The agency with the job sees your words, photo and pin.</p>}
        <button type="button" className="report-confirm" disabled={processing || submit.busy || missing.length > 0} onClick={confirm}>
          {submit.busy ? 'Saving…' : 'Confirm report'}
        </button>
        <div className="actions">
          <button type="button" className="quiet" disabled={submit.busy || processing} onClick={goBack}>Edit answers</button>
          <button type="button" className="quiet" disabled={submit.busy || processing} onClick={() => setStage('text')}>Edit description</button>
          <button type="button" className="quiet" disabled={submit.busy || processing} onClick={() => setStage('location')}>Edit location</button>
        </div>
      </>}
      {saved && receipt && <>
        <section className="card stack saved-report" aria-label="Report summary">
          <blockquote>{saved.report?.text || intake.words || text}</blockquote>
          {saved.timeline.status === 'unresolved' && <h2>{reportStatusLabel(saved.timeline)}</h2>}
          <dl className="facts saved-facts">
            <div><dt>Who has it now</dt><dd>{saved.timeline.jobs.length ? projectProgress(saved.timeline).owner : 'No agency assigned'}</dd></div>
            <div><dt>What happens next</dt><dd>{saved.timeline.status === 'unresolved' ? citizenUnassignedReason(saved) : reportNextStep(saved.timeline, receipt.nextStep)}</dd></div>
          </dl>
          {saved.routing?.disposition === 'offer_unconfirmed' && <p>Offered with ownership unconfirmed.</p>}
          <div className="actions">
            <Link className="button" to="/citizen/reports/$projectId" params={{ projectId: saved.id }}>Open project timeline</Link>
          </div>
        </section>
        <RepairBridge jobs={saved.timeline.jobs} />
        {saved.routing && <details className="card routing-details">
          <summary>{saved.routing.disposition.startsWith('offer') ? 'Why this agency?' : 'Routing details'}</summary>
          <Routing routing={saved.routing} problemType={saved.timeline.problemType} sortedByAi={intake.suggestedByAi} />
        </details>}
        <button type="button" className="quiet" onClick={() => {
          updateDraft(intake.separate.filter((_, index) => index !== Number(answers.first)).map(item => item.words).join('. '));
          setSuggestion(null); setPin(null); setAnswers({}); setAnswerHistory([]); setPhoto(null); setArea('');
          setSampleType(undefined); setRejected(0); setSummaryConfirmed(false); setStage('text');
        }}>Make another report</button>
      </>}
    </div>
    {stage !== 'result' && <aside className="card report-side">
      <h2>{stage === 'text' ? 'How it works' : 'Your words'}</h2>
      {stage === 'text' ? <p>Tell us what happened. CitySetu works out who should handle it and shows you what happens next.</p>
        : <blockquote>{intake.words || text}</blockquote>}
    </aside>}
  </section>;
}

function QuickQuestion({ question, onAnswer, onBack }: {
  question: ReportQuestion; onAnswer: (value: string) => void; onBack: () => void;
}) {
  return <>
    <p className="small muted">Question {question.number} of up to 3</p>
    <h2>{question.prompt}</h2>
    <div className="actions">{question.answers.map(([value, label]) =>
      <button type="button" className="quiet" key={value} onClick={() => onAnswer(value)}>{label}</button>)}</div>
    <button type="button" className="quiet" onClick={onBack}>Back</button>
  </>;
}
