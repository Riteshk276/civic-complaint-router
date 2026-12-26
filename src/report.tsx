import knowledge from '../data/sorting-knowledge.json';
import samples from '../data/seed-projects.json';
import { departmentLabel } from './project-ui';
import { Link } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { locate, type Pin } from '../supabase/functions/_shared/location';
import { backend, type ConfirmedReport } from './backend';
import { findAgency, type OwnershipResult, type ReportClues } from './domain/ownership';
import { useDemo } from './frame';
import { delhiPin, LocationPicker } from './location-picker';
import { PhotoPicker, usePhotoUpload } from './photos';
import { reconcileReportSuggestion } from './report-intake';
import type { ReportSuggestion } from './report-sort';
import { RemoteError, useCommand } from './remote';
import { problemName, problemTypes, reportsLowPressure, suggestTypes } from './suggest';

const aiSortingEnabled = import.meta.env.VITE_REPORT_CHAT_ENABLED === 'true';

const categories = [
  { label: 'Water or sewage', image: '💧', types: ['sewer', 'silt', 'storm_drain', 'waterlogging', 'water_leak'] },
  { label: 'Road', image: '🛣', types: ['road_damage', 'road_dug'] },
  { label: 'Cover', image: '◉', types: ['cover'] },
  { label: 'Waste', image: '🗑', types: ['garbage', 'debris'] },
];

type Choice = readonly [value: string, label: string];
const unsure: Choice = ['', 'I’m not sure'];
const roads: Choice[] = [['colony', 'Colony road'], ['pwd', 'PWD road']];
const agencies: Choice[] = [['MCD', 'MCD'], ['DJB', 'DJB'], ['PWD', 'PWD']];
const water: Choice[] = [['rainwater', 'Rainwater'], ['sewage', 'Sewage'], ['pipe', 'Water from a pipe']];
const areas: Choice[] = [['NDMC', 'NDMC'], ['Delhi Cantonment Board', 'Delhi Cantonment Board'], ['DDA', 'DDA'], ['I&FC', 'I&FC (large open drains)'], ['NHAI', 'NHAI'], ['DSIIDC', 'DSIIDC'], ['DUSIB', 'DUSIB']];
type Follow = NonNullable<ReportClues['follow_up']>;
type Stage = 'text' | 'type' | 'question' | 'location' | 'follow' | 'summary' | 'edit' | 'result';

type Question = { key: 'road_type' | 'cleaned_by' | 'water_source'; prompt: string; options: Choice[] };
function intakePrompt(id: string) {
  return knowledge.questions.find(question => question.id === id)!.prompt;
}
const roadQuestion: Question = { key: 'road_type', prompt: intakePrompt('road'), options: roads };
function intakeQuestion(type: string): Question | undefined {
  if (['storm_drain', 'road_damage', 'road_dug', 'sewer', 'water_leak', 'footpath', 'street_light'].includes(type)) return roadQuestion;
  if (type === 'cover') return { key: 'water_source', prompt: intakePrompt('under_cover'), options: water };
  if (type === 'silt') return { key: 'cleaned_by', prompt: intakePrompt('cleaner'), options: agencies };
}

function routingChoices(routing: OwnershipResult, clues: ReportClues): { key: keyof Follow; options: Choice[]; prompt?: string } {
  switch (routing.rules[0]?.id) {
    case 'R05':
      return !clues.road_type ? { key: 'road_type', options: roads, prompt: roadQuestion.prompt }
        : { key: 'water_source', options: water };
    case 'R09': return { key: 'water_source', options: water };
    case 'R06':
      return { key: 'agency', options: agencies, prompt: 'Does a sign name who looks after this drain?' };
    case 'R12':
    case 'R07':
      return !Object.hasOwn(clues, 'road_type') ? { key: 'road_type', options: roads }
        : { key: 'agency', options: agencies, prompt: routing.rules[0].id === 'R12'
          ? 'Does a sign name who looks after this drain?' : 'Does a sign name who looks after this road?' };
    case 'R11':
    case 'R13': return { key: 'agency', options: [] };
  }
  return { key: 'agency', options: agencies };
}

const factFields = [
  { key: 'road_type', follow: 'road_type', label: 'Kind of road', options: roads },
  { key: 'water_source', follow: 'water_source', label: 'Water source', options: water },
  { key: 'cleaned_by', follow: 'cleaned_by', label: 'Who cleaned the drain', options: agencies },
  { key: 'sign_agency', follow: 'agency', label: 'Agency named on a sign or record', options: agencies },
] as const;

function factAnswer(clues: ReportClues, field: typeof factFields[number]) {
  return String(clues.follow_up?.[field.follow] ?? clues[field.key] ?? '');
}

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
      : routing.agencies.length === 0 ? <p>There isn’t enough information to assign an agency. Your report is saved.</p>
        : <>
          {!sent && <p>Possible agencies</p>}
          <ul>{routing.agencies.map(item => <li key={item.agency}>{item.agency} · {departmentLabel(item.subDepartment)}</li>)}</ul>
        </>}
    {routing.disposition === 'site_check' && <p>The Inspector will check the site before an agency is assigned.</p>}
    {routing.disposition === 'offer_unconfirmed' && <p>Offered with ownership unconfirmed.</p>}
    {routing.confidence && <p>Confidence · <strong>{routing.confidence}</strong></p>}
    {routing.disposition !== 'not_handled' && <p>{routing.reason}</p>}
    <ul>{routing.rules.flatMap(rule => rule.sources.length ? rule.sources.map((source, index) =>
      <li key={rule.id + source}>{source.startsWith('https://')
        ? <a href={source} target="_blank" rel="noreferrer">{rule.sourceDetails?.[index]?.title ?? ('Source for ' + rule.id + (index ? ' (' + (index + 1) + ')' : ''))}</a>
        : source}{rule.strength === 'unverified' && ' · ownership unverified'}</li>)
      : [<li key={rule.id}>{rule.id} · ownership unverified</li>])}</ul>
  </div>;
}

export function Report() {
  const { day } = useDemo();
  const [stage, setStage] = useState<Stage>('text');
  const [text, setText] = useState('');
  const [type, setType] = useState('');
  const [category, setCategory] = useState<number>();
  const [browsing, setBrowsing] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<ReportSuggestion | null>(null);
  const [suggesting, setSuggesting] = useState(false);
  const [aiConsent, setAiConsent] = useState(() => sessionStorage.getItem('citysetu-ai-consent') === 'true');
  const sorting = useRef(false);

  const [clues, setClues] = useState<ReportClues>({});
  const [pin, setPin] = useState<Pin | null>(null);
  const [area, setArea] = useState('');
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState<Awaited<ReturnType<typeof backend.create>>>();
  const upload = usePhotoUpload();
  const submit = useCommand<Awaited<ReturnType<typeof backend.create>>>();
  const step = useRef<HTMLDivElement>(null);
  const [visitedStep, setVisitedStep] = useState(false);
  useEffect(() => {
    if (stage !== 'text' || visitedStep) step.current?.focus();
  }, [stage, visitedStep]);


  const suggestions = suggestTypes(text);
  const wordTie = !aiSuggestion && suggestions.length > 1 && suggestions[0].score === suggestions[1].score;
  const question = intakeQuestion(type);
  const preliminary = findAgency({ ...clues, rulesVersion: 2, problem_type: type, area, coverage: locate(pin, true).coverage });
  const choices = routingChoices(preliminary, clues);
  const askAiType = aiSuggestion && (!aiSuggestion.sure || aiSuggestion.twoProblems || aiSuggestion.type === 'something_else');
  const aiTypes = aiSuggestion ? [aiSuggestion.type, ...aiSuggestion.alternatives].filter(id => id !== 'something_else') : [];
  const categoriesVisible = browsing || (!aiSuggestion && !suggestions.length);

  function openTypeChoices(manual = false, result: ReportSuggestion | null = null) {
    setVisitedStep(true);
    setAiSuggestion(result);
    setBrowsing(manual);
    setCategory(undefined);
    setStage('type');
  }

  async function suggestWithAi() {
    if (sorting.current || !text.trim()) return;
    sorting.current = true;
    setSuggesting(true);
    try {
      const result = await backend.sortReport(text, aiConsent);
      openTypeChoices(false, reconcileReportSuggestion(text, result));
    } finally {
      sorting.current = false;
      setSuggesting(false);
    }
  }

  function chooseType(next: string) {
    setType(next);
    const understood: ReportClues = Object.fromEntries(aiSuggestion?.facts.map(fact => [fact.kind, fact.value]) ?? []);
    if (next === 'no_water') understood.low_pressure = reportsLowPressure(text);
    setClues(understood);
    submit.clear();
    const nextQuestion = intakeQuestion(next);
    setStage(nextQuestion && (next === 'cover' || !understood[nextQuestion.key]) ? 'question' : 'location');
  }

  function locateReport(next: Pin | null) {
    setPin(next);
    setClues({ ...clues, follow_up: undefined });
    submit.clear();
    const routing = findAgency({ ...clues, rulesVersion: 2, follow_up: undefined, problem_type: type, area, coverage: locate(next, true).coverage });
    setStage(routing.nextQuestion ? 'follow' : 'summary');
  }

  function sample() {
    setAiSuggestion(null);
    const openingStory = samples[0];
    setType(openingStory.problem_type);
    setText(openingStory.citizen_words ?? '');
    setPin(delhiPin);
    setClues({ road_type: openingStory.road_type });
    setArea('');
    setPhoto(null);
    submit.clear();
    setStage('summary');
  }

  function confirm() {
    const report: ConfirmedReport = { ...clues, problem_type: type, text, pin, pinConfirmed: Boolean(pin), area };
    void submit.run(async id => {
      if (photo) report.photoPath = await upload(photo);
      return backend.create(id, day, report);
    }, response => {
      setReceipt(response);
      setStage('result');
    });
  }

  return <section className="stack">
    <h1>Report</h1>
    <div className="stack report-step" ref={step} tabIndex={-1}>
      {stage === 'text' && <form className="stack" onSubmit={event => {
        event.preventDefault();
        if (!text.trim()) return;
        if (aiSortingEnabled && aiConsent) void suggestWithAi();
        else openTypeChoices();
      }}>
        <label htmlFor="report-text"><span className="question-title">What is wrong?</span></label>
        <p id="report-hint">Use Hindi, English or mixed words. Please leave out names and phone numbers.</p>
        <textarea id="report-text" aria-describedby="report-hint" rows={4} maxLength={4000} required value={text} disabled={suggesting}
          onChange={event => setText(event.target.value)} />
        {aiSortingEnabled && <>
          <p id="ai-notice">If you ask for an AI suggestion, we send up to 500 characters of your words to Google Gemini. If it does not answer, we send them to OpenRouter. Google may use them to improve its products, and people at Google may read them. We remove email addresses and phone numbers. Do not type names, addresses or other private details.</p>
          <label><input type="checkbox" checked={aiConsent} onChange={event => {
            setAiConsent(event.target.checked);
            if (event.target.checked) sessionStorage.setItem('citysetu-ai-consent', 'true');
            else sessionStorage.removeItem('citysetu-ai-consent');
          }} /> I am 18 or older, and I am not in the EEA, Switzerland or the UK.</label>
        </>}
        <button type="submit" aria-describedby={aiSortingEnabled ? 'ai-notice' : undefined} disabled={!text.trim() || suggesting}>
          {suggesting ? 'Finding a type…' : aiSortingEnabled && aiConsent ? 'Ask AI to suggest a type' : 'Continue'}
        </button>
        {aiSortingEnabled && <button type="button" className="quiet" disabled={suggesting} onClick={() => openTypeChoices(true)}>
          Choose the type myself
        </button>}
        <button type="button" className="quiet" disabled={suggesting} onClick={sample}>Try a sample report</button>
      </form>}
      {stage === 'type' && <>
        <h2>{aiSuggestion?.twoProblems ? 'Which problem should we report first?'
          : askAiType || wordTie ? 'Which problem best fits?' : 'Which type fits?'}</h2>
        {!categoriesVisible && aiSuggestion && <>
          {askAiType ? <>
            <p className="small muted">Suggested by AI</p>
            {aiTypes.map(id => <button type="button" className="quiet" onClick={() => chooseType(id)}
              key={id}>{problemName(id)}</button>)}
          </> : <>
            <article className="card">
              <p className="small muted">Suggested by AI</p>
              <h3>{problemName(aiSuggestion.type)}</h3>
              <p>{aiSuggestion.reason}</p>
              <button type="button" onClick={() => chooseType(aiSuggestion.type)}>Use this type</button>
            </article>
            {aiSuggestion.alternatives.map(id => <button type="button" className="quiet" onClick={() => chooseType(id)}
              key={id}>{problemName(id)}</button>)}
          </>}
          <button type="button" className="quiet" onClick={() => setBrowsing(true)}>Choose the type myself</button>
        </>}
        {!categoriesVisible && !aiSuggestion && <>
          {!wordTie && <article className="card">
            <h3>{suggestions[0].name_en}</h3><p lang="hi">{suggestions[0].name_hi}</p>
            <p>Suggested because your report contains “{suggestions[0].matched}”.</p>
            <button type="button" onClick={() => chooseType(suggestions[0].id)}>Use this type</button>
          </article>}
          {suggestions.slice(wordTie ? 0 : 1).map(item => <button type="button" className="quiet" onClick={() => chooseType(item.id)}
            key={item.id}>{item.name_en}</button>)}
          <button type="button" className="quiet" onClick={() => setBrowsing(true)}>Browse other types</button>
        </>}
        {categoriesVisible && (category === undefined ? <div className="category-grid">
          {categories.map((item, index) => <button type="button" className="quiet category" onClick={() => setCategory(index)}
            key={item.label}><span aria-hidden="true">{item.image}</span>{item.label}</button>)}
        </div> : <>
          {categories[category].types.map(id => {
            const item = problemTypes.find(type => type.id === id)!;
            return <button type="button" className="quiet type-option" onClick={() => chooseType(id)} key={id}>
              {item.name_en}<span lang="hi">{item.name_hi}</span>
            </button>;
          })}
          <button type="button" className="quiet" onClick={() => setCategory(undefined)}>Back to categories</button>
        </>)}
        <button type="button" className="quiet" onClick={() => chooseType('something_else')}>Something else</button>
        <button type="button" className="quiet" onClick={() => setStage('text')}>Edit description</button>
      </>}
      {stage === 'question' && question && <QuickQuestion prompt={question.prompt} options={question.options} onAnswer={value => {
        setClues({ ...clues, [question.key]: value });
        setStage('location');
      }} />}
      {stage === 'location' && <>
        <details>
          <summary>Known area or asset operator (optional)</summary>
          <label>Known area or asset operator<select value={area} onChange={event => setArea(event.target.value)}>
            <option value="">I’m not sure</option>
            {areas.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select></label>
        </details>
        <LocationPicker initial={pin} onConfirm={locateReport} />
        <button type="button" className="quiet" onClick={() => setStage('type')}>Change problem type</button>
      </>}
      {stage === 'follow' && <QuickQuestion prompt={choices.prompt ?? preliminary.nextQuestion ?? 'Do you have a clue about the owner?'}
        options={choices.options} extra={preliminary.rules[0]?.id === 'R13'
          ? <button type="button" className="quiet" onClick={() => setStage('location')}>Set a pin</button>
          : preliminary.rules[0]?.id === 'R11'
            ? <button type="button" className="quiet" onClick={() => setStage('type')}>Choose a problem type</button>
            : undefined} onAnswer={value => {
          setClues({ ...clues, follow_up: value ? { [choices.key]: value } : {} });
          setStage('summary');
        }} />}
      {stage === 'summary' && <>
        <h2>What we understood</h2>
        <article className="card">
          <h3>{problemName(preliminary.problemType ?? type)}</h3><p>{text}</p>
          <p>{pin ? 'Pin · ' + pin.lat + ', ' + pin.lon : 'No location pin'}</p>
          {area && <p>{area}</p>}
          {factFields.map(field => {
            const value = factAnswer(clues, field);
            const label = field.options.find(([id]) => id === value)?.[1];
            return label && <p key={field.key}>{field.label} · {label}{field.key === 'road_type' && ' (unverified clue)'}</p>;
          })}
        </article>
        <fieldset disabled={submit.busy}>
          <legend>Attach a photo</legend>
          <PhotoPicker value={photo} onChange={value => { setPhoto(value); submit.clear(); }} onBusy={setProcessing} />
        </fieldset>
        <RemoteError error={submit.error} />
        <p className="small">The agency with the job sees your words, photo and pin.</p>
        <button type="button" disabled={processing || submit.busy} onClick={confirm}>{submit.busy ? 'Saving…' : 'Confirm report'}</button>
        <div className="actions">
          <button type="button" className="quiet" disabled={submit.busy || processing}
            onClick={() => { submit.clear(); setStage('edit'); }}>Change what we understood</button>
          <button type="button" className="quiet" disabled={submit.busy || processing} onClick={() => { submit.clear(); setStage('text'); }}>Edit description</button>
          <button type="button" className="quiet" disabled={submit.busy || processing} onClick={() => { submit.clear(); setStage('location'); }}>Edit location</button>
        </div>
      </>}
      {stage === 'edit' && <form className="stack" onSubmit={event => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const next = String(values.get('problem_type'));
        const updated: ReportClues = Object.fromEntries(factFields.flatMap(field => {
          const value = values.get(field.key);
          return value || field.key === 'road_type' ? [[field.key, value || '']] : [];
        }));
        if (next === 'no_water') updated.low_pressure = reportsLowPressure(text);
        if (clues.follow_up && next === type) updated.follow_up = {};
        setType(next);
        setClues(updated);
        const routing = findAgency({ ...updated, rulesVersion: 2, problem_type: next, area, coverage: locate(pin, true).coverage });
        setStage(routing.nextQuestion ? 'follow' : 'summary');
      }}>
        <h2>Change what we understood</h2>
        <label>Problem type<select name="problem_type" defaultValue={type}>
          {problemTypes.map(item => <option key={item.id} value={item.id}>{item.name_en}</option>)}
          {Object.entries(knowledge.notHandled).map(([id, item]) =>
            <option key={id} value={id}>{item.name_en}</option>)}
          <option value="something_else">Something else</option>
        </select></label>
        {factFields.map(field => <label key={field.key}>{field.label}
          <select name={field.key} defaultValue={factAnswer(clues, field)}>
            <option value="">I’m not sure</option>
            {field.options.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>)}
        <div className="actions">
          <button type="submit">Save changes</button>
          <button type="button" className="quiet" onClick={() => setStage('summary')}>Cancel</button>
        </div>
      </form>}
      {stage === 'result' && receipt && <>
        <h2>Report saved</h2>
        <Routing routing={receipt.view.routing!} problemType={receipt.view.timeline.problemType} sortedByAi={Boolean(aiSuggestion)} />
        <Link className="button" to="/citizen/reports/$projectId" params={{ projectId: receipt.view.id }}>Open project timeline</Link>
        <button type="button" className="quiet" onClick={() => {
          if (!aiSuggestion?.twoProblems) setText('');
          setAiSuggestion(null); setPin(null); setClues({}); setType(''); setPhoto(null); setArea(''); setStage('text');
        }}>Make another report</button>
      </>}
    </div>
  </section>;
}

function QuickQuestion({ prompt, options, onAnswer, extra }: {
  prompt: string; options: Choice[]; onAnswer: (value: string) => void; extra?: React.ReactNode;
}) {
  return <><h2>A quick question</h2><p className="chat">{prompt}</p>
    <div className="actions">{[...options, unsure].map(([value, label]) =>
      <button type="button" className="quiet" key={label} onClick={() => onAnswer(value)}>{label}</button>)}
      {extra}
    </div></>;
}
