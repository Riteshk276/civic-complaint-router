import { dateLabel } from './demo-date';
import { Link } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { backend } from './backend';
import { suggestedPartOrder, type Action, type ProblemType } from './domain/handover';
import type { Desk as DeskId, DeskView } from './domain/side-views';
import type { RoadStatus } from './domain/road-status';
import { toAgency, toRoadType, type RoadType } from './domain/ownership';
import samplePicture from './assets/sample-proof.png';
import { useDemo } from './frame';
import { desks, readSide } from './demo-side';
import { PhotoPicker, usePhotoUpload } from './photos';
import { currentJobHolder, DeskBridge, JobFacts, jobLabels, ProofView } from './project-ui';
import { LoadingState, RemoteError, useCommand, useResource } from './remote';
import { PublicHistory } from './timeline';
import { problemName, problemTypes } from './suggest';

const actionLabels = {
  accept: 'Accept', start: 'Start work', submit: 'Submit proof',
  pass: 'Pass check', fail: 'Send back', record_site: 'Record site check', record_road: 'Record road type',
};
type DeskAction = keyof typeof actionLabels;
type Job = DeskView['job'];
const agencyGroups = ['Late', 'Offered', 'Active', 'Waiting', 'Done'] as const;
const inspectionGroups = ['Late', 'Site checks', 'Proof checks', 'Done'] as const;

function group(job: Job, desk: DeskId) {
  if (job.status === 'done') return 'Done';
  if (job.late) return 'Late';
  if (desk === 'inspector') return job.status === 'submitted' ? 'Proof checks' : 'Site checks';
  if (job.status === 'offered') return 'Offered';
  if (['waiting', 'submitted', 'joint_inspection', 'site_check'].includes(job.status)) return 'Waiting';
  return 'Active';
}

export function AgencyDesk({ jobId }: { jobId?: string }) {
  const { day } = useDemo();
  const desk = readSide();
  return desk && desk !== 'citizen' ? <Desk key={desk} desk={desk} day={day} jobId={jobId} /> : null;
}

function Desk({ desk, day, jobId }: { desk: DeskId; day: string; jobId?: string }) {
  const [notice, setNotice] = useState('');
  const [completed, setCompleted] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<string>();
  const [followedJob, setFollowedJob] = useState<string>();
  const result = useResource(desk + day + (jobId ?? ''), async () => {
    if (!jobId) return backend.desk(desk, day);
    const job = await backend.job(desk, jobId, day);
    return job ? [job] : null;
  });
  const entries = result.data;

  useEffect(() => {
    if (entries && selectedGroup === undefined) {
      const groups = desk === 'inspector' ? inspectionGroups : agencyGroups;
      setSelectedGroup(groups.find(name => entries.some(({ job }) => group(job, desk) === name)) ?? groups[0]);
    }
  }, [desk, entries, selectedGroup]);

  function saved(reply: Awaited<ReturnType<typeof backend.action>>) {
    setNotice(reply.nextStep);
    if (!jobId && reply.view && 'job' in reply.view) {
      setSelectedGroup(group(reply.view.job, desk));
      setFollowedJob(reply.view.job.id);
    }
    if (jobId && !reply.view) setCompleted(true);
    result.reload();
  }

  if (jobId && completed) return <section className="card stack page-state">
    <h1>Job updated</h1><p className="notice" role="status">{notice}</p>
    <div className="actions"><Link className="button" to="/agency/$desk" params={{ desk }}>Back to desk</Link></div>
  </section>;

  if (jobId && entries === null) return <section className="card stack page-state">
    <h1>Job not found</h1><p>This job is unavailable on this desk.</p>
    <div className="actions"><Link className="button" to="/agency/$desk" params={{ desk }}>Back to desk</Link></div>
  </section>;

  const groups = desk === 'inspector' ? inspectionGroups : agencyGroups;
  const queues = groups.map(name => ({ name, items: entries?.filter(({ job }) => group(job, desk) === name) ?? [] }));
  const activeGroup = selectedGroup ?? queues.find(queue => queue.items.length)?.name ?? groups[0];
  return <section className="stack">
    {!jobId && <header><p className="small muted">Demo role · {desks[desk]}</p>
      <h1>{desk === 'inspector' ? 'Inspector’s desk' : 'My desk'}</h1></header>}
    {notice && <p className="notice" role="status">{notice}</p>}
    {result.loading && <LoadingState>Loading desk…</LoadingState>}
    <RemoteError error={result.error} retry={result.reload} />
    {entries?.length === 0 && <p className="card muted">This desk has no jobs to show yet.</p>}
    {entries && (jobId ? entries.map(entry => <DeskJob key={entry.job.id} entry={entry} desk={desk} day={day} onSaved={saved} detailed />)
      : <div className="desk-queues">
        <div className="desk-tabs" aria-label="Job groups">{queues.map(({ name, items }) =>
          <button type="button" key={name} aria-pressed={activeGroup === name}
            className={`${activeGroup === name ? '' : 'quiet'}${name === 'Late' && items.length ? ' late-tab' : ''}`}
            onClick={() => { setSelectedGroup(name); setFollowedJob(undefined); }}>{name} <span>({items.length})</span></button>)}</div>
        {queues.filter(queue => queue.name === activeGroup).map(({ name, items }) => {
          const sortedItems = followedJob ? [...items].sort((a, b) => Number(b.job.id === followedJob) - Number(a.job.id === followedJob)) : items;
          const cards = (rows: DeskView[]) => rows.map(entry => <DeskJob key={entry.job.id} entry={entry} desk={desk} day={day} onSaved={saved} />);
          return <section className="stack work-group" key={name} aria-label={name}>
            <h2>{name} <span className="count">({items.length})</span></h2>
            {cards(sortedItems.slice(0, 1))}
            {items.length > 1 && <details className="more-group"><summary><span className="when-closed">See all</span><span className="when-open">Show less</span></summary><div className="stack">{cards(sortedItems.slice(1))}</div></details>}
            {!items.length && <p className="small muted">{name === 'Late' ? 'No late jobs.' : 'No jobs.'}</p>}
          </section>;
        })}
      </div>)}
  </section>;
}

function DeskJob({ entry, desk, day, onSaved, detailed = false }: {
  entry: DeskView; desk: DeskId; day: string; onSaved: (reply: Awaited<ReturnType<typeof backend.action>>) => void; detailed?: boolean;
}) {
  const { job, actions, staff, escalation, facts } = entry;
  const [showEarlier, setShowEarlier] = useState(false);
  const [editor, setEditor] = useState<DeskAction>();
  const returnFocus = useRef<DeskAction | undefined>(undefined);
  const action = useCommand<Awaited<ReturnType<typeof backend.action>>>();
  const upload = usePhotoUpload();
  const direct = (type: DeskAction) => type === 'accept' || (type === 'pass' && !job.roadTypeNeededAtCheck && !entry.wholeCheck);
  const primary = actions[0];

  function save(type: DeskAction, extra: Omit<Action, 'id' | 'type' | 'actor' | 'jobId'> = {}, photo?: Blob) {
    void action.run(async id => {
      if (photo && extra.proof) extra = { ...extra, proof: { ...extra.proof, photo: await upload(photo) } };
      return backend.action(entry.projectId, day, { ...extra, id, type, actor: desks[desk], jobId: job.id });
    }, reply => { setEditor(undefined); onSaved(reply.nextStep === 'Project updated.' ? { ...reply, nextStep: type === 'accept' ? 'Job accepted. Start work when ready.' : type === 'start' ? 'Work started. Submit proof when the work is complete.' : type === 'submit' ? 'Proof submitted. The Inspector will check it.' : reply.nextStep } : reply); });
  }

  const ownAgency = currentJobHolder(job) === job.agency;
  const holder = ownAgency ? staff?.name : job.roadOwnerNeeded ? 'Inspector' : undefined;
  const Title = detailed ? 'h1' : 'h3';

  return <article className={detailed ? 'stack opened-job' : 'card stack desk-job'} data-job>
    <header>
      {detailed && <Link className="target-link" to="/agency/$desk" params={{ desk }}>Back to desk</Link>}
      <p className="small muted">{entry.sample ? entry.sample + ' · ' : ''}{entry.road}</p>
      <Title className="capitalize">{job.kind}</Title>
      <JobFacts job={job} holder={holder} />
      {job.ownership === 'not_confirmed' && <p className="small">Ownership unconfirmed</p>}
      {(job.roadOwnerNeeded || job.roadTypeNeededAtCheck) && <p className="small">Road type needed</p>}
      {detailed && job.missingFact && <p className="small">{job.missingFact}</p>}
      {detailed && desk === 'inspector' && job.inspectionAgencies.length > 0 && <p className="small">Possible agencies · {job.inspectionAgencies.join(' and ')}</p>}
      {job.late && escalation && <p className="small late-text">Escalates to {escalation.name} · {escalation.post} · {escalation.contact}</p>}
      {!detailed && <Link className="target-link" to="/agency/$desk/jobs/$jobId" params={{ desk, jobId: job.id }}>Open job</Link>}
    </header>
    {detailed && <div className="desk-next-heading"><h2>{desk === 'inspector' ? 'Check this job' : 'Next action'}</h2>
      {actions.length === 0 && <p className="small muted">{job.status === 'waiting' ? 'This job is waiting for handover.' : 'No action is due on this desk.'}</p>}
    </div>}
    {!detailed && <DeskBridge jobs={entry.linkedJobs} compact />}
    {entry.earlier && <div className="stack">
      <button type="button" className="quiet" aria-expanded={showEarlier}
        onClick={() => setShowEarlier(value => !value)}>See earlier findings</button>
      {showEarlier && <>
        {(entry.reportWords || entry.reportPhoto) && <section aria-label="From the citizen">
          <h4>From the citizen</h4>
          {entry.reportWords && <p>{entry.reportWords}</p>}
          {entry.reportPhoto && <img className="photo" src={entry.reportPhoto} alt="Photo attached to the original report" />}
        </section>}
        <section aria-label="From earlier agencies">
          <h4>From earlier agencies</h4>
          {entry.earlier.map((finding, index) => <div className="card" key={index}>
            <p>{[finding.agency, finding.stage, dateLabel(finding.day)].filter(Boolean).join(' · ')}</p>
            <ProofView proof={finding} />
          </div>)}
        </section>
      </>}
    </div>}
    {entry.proof && <ProofView proof={entry.proof} />}
    {entry.proof?.roadDug !== undefined && <p>Was the road dug up for this work? {entry.proof.roadDug ? 'Yes' : 'No'}</p>}
    <RemoteError error={action.error} />
    {editor ? <DeskEditor type={editor} seed={Boolean(entry.sample)} entry={entry} busy={action.busy}
      clear={action.clear} close={() => { action.clear(); returnFocus.current = editor; setEditor(undefined); }} save={(extra, photo) => save(editor, extra, photo)} />
      : <div className="actions">{actions.map(type => <button type="button" key={type} disabled={action.busy}
        className={type === primary ? '' : 'quiet'} ref={node => { if (node && returnFocus.current === type) { node.focus(); returnFocus.current = undefined; } }} onClick={() => {
          if (direct(type)) save(type);
          else { action.clear(); setEditor(type); }
        }}>{actionLabels[type]}</button>)}</div>}
    {detailed && <DeskBridge jobs={entry.linkedJobs} />}
    <details className="job-details">
      <summary>Job details</summary>
      <p>{problemName(job.problemType)}</p><p>{entry.reason}</p>
      {!detailed && job.missingFact && <p>{job.missingFact}</p>}
      {!detailed && desk === 'inspector' && job.inspectionAgencies.length > 0 && <p>Possible agencies · {job.inspectionAgencies.join(' and ')}</p>}
      {facts.roadType && <p>{facts.roadType === 'pwd' ? 'PWD road' : 'Colony road'}</p>}
      {facts.cleaner && <p>Who cleaned the drain · {facts.cleaner}</p>}
      {facts.sign && <p>Agency named on a sign or record · {facts.sign}</p>}
      {facts.waterSource && <p>Water source · {facts.waterSource}</p>}
      {facts.outlet && <p>Where water comes out · {facts.outlet}</p>}
      {facts.coverShape && <p>Cover shape · {facts.coverShape}</p>}
      {desk !== 'inspector' && <p>{staff ? <>{staff.name} · {staff.post} · {staff.contact}</>
        : 'No fictional staff member is assigned yet.'}</p>}
      {escalation && !job.late && <p>Escalation contact · {escalation.name} · {escalation.post} · {escalation.contact}</p>}
      {entry.location && <div><p>{entry.exactLocation ? 'Confirmed pin' : 'Approximate location'} · {Number(entry.location.lat.toFixed(6))}, {Number(entry.location.lon.toFixed(6))}
        </p><p className="small muted">Opening the map shares the displayed pin with OpenStreetMap.</p>
        <a className="target-link" href={`https://www.openstreetmap.org/?mlat=${Number(entry.location.lat.toFixed(6))}&mlon=${Number(entry.location.lon.toFixed(6))}#map=18/${Number(entry.location.lat.toFixed(6))}/${Number(entry.location.lon.toFixed(6))}`}
          target="_blank" rel="noreferrer">Open map</a></div>}
      {entry.reportPhoto && <img className="photo" src={entry.reportPhoto} alt="Photo attached to the original report" />}
      {entry.citizenReason && <p>Citizen’s reason · {entry.citizenReason}</p>}
      {!detailed && <PublicHistory events={entry.history} />}
    </details>
    {detailed && <PublicHistory events={entry.history} />}
  </article>;
}

type ActionFields = Omit<Action, 'id' | 'type' | 'actor' | 'jobId'>;
function PartChoices({ parts, setParts, ordered }: {
  parts: ProblemType[]; setParts: (parts: ProblemType[]) => void; ordered: boolean;
}) {
  return <>
    <fieldset className="stack">
      <legend>Parts that need work</legend>
      {suggestedPartOrder.map(part => <label className="check" key={part}>
        <input type="checkbox" checked={parts.includes(part)} disabled={parts.length === 3 && !parts.includes(part)}
          onChange={event => setParts(event.target.checked ? suggestedPartOrder.filter(item => item === part || parts.includes(item))
            : parts.filter(item => item !== part))} />{problemName(part)}
      </label>)}
    </fieldset>
    {ordered && parts.length > 1 && <fieldset>
      <legend>Which must be done first?</legend>
      <ol>{parts.map((part, index) => <li key={part}>{problemName(part)} {index > 0 &&
        <button type="button" className="quiet" aria-label={'Move ' + problemName(part) + ' earlier'} onClick={() => {
          const next = [...parts];
          [next[index - 1], next[index]] = [next[index], next[index - 1]];
          setParts(next);
        }}>Move earlier</button>}</li>)}</ol>
    </fieldset>}
  </>;
}

function DeskEditor({ type, seed, entry, busy, save, clear, close }: {
  type: DeskAction; seed: boolean; entry: DeskView; busy: boolean;
  save: (extra: ActionFields, photo?: Blob) => void; clear: () => void; close: () => void;
}) {
  const { job, facts } = entry;
  const [reason, setReason] = useState('');
  const [correctedType, setCorrectedType] = useState<string>(job.proposedParts?.length && type === 'record_site' ? 'multiple' : job.problemType === 'something_else' ? '' : job.problemType);
  const [parts, setParts] = useState<ProblemType[]>(() => suggestedPartOrder.filter(part => job.proposedParts?.includes(part)));
  const [roadType, setRoadType] = useState<RoadType>();
  const [sign, setSign] = useState('');
  const [cleaner, setCleaner] = useState('');
  const [note, setNote] = useState('');
  const [roadStatus, setRoadStatus] = useState<RoadStatus>('open');
  const [roadEnd, setRoadEnd] = useState('');
  const [roadOpenAgain, setRoadOpenAgain] = useState(false);
  const [roadDug, setRoadDug] = useState<boolean>();
  const [wholeFixed, setWholeFixed] = useState<boolean>();
  const [waterSource, setWaterSource] = useState('');
  const [check, setCheck] = useState(false);
  const [sample, setSample] = useState(false);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [processing, setProcessing] = useState(false);
  const firstStart = type === 'start' && job.status === 'accepted' && (job.firstJob || job.linked);
  const asksFinding = firstStart || type === 'record_site';
  const needsEnd = type === 'start' && roadStatus !== 'open';
  const asksReopening = type === 'submit' && entry.roadClosure && Date.parse(entry.roadClosure.endsAt) > Date.now();
  const multiple = asksFinding && correctedType === 'multiple';
  const wholeCheck = type === 'pass' && entry.wholeCheck;
  const remaining = Boolean(wholeCheck) && wholeFixed === false;
  const siteParts = (multiple && type === 'record_site') || remaining;
  const chosen = multiple || remaining ? parts : [correctedType];
  const usesWater = chosen.some(part => part === 'cover' || part === 'waterlogging');
  const usesCleaner = chosen.includes('silt');
  const asksWater = (type === 'record_site' || remaining) && usesWater && (!siteParts || !facts.waterSource);
  const asksCleaner = (type === 'record_site' || remaining) && usesCleaner && (!siteParts || !facts.cleaner);
  const water = waterSource || (siteParts && usesWater ? facts.waterSource : undefined);
  const cleanerAgency = toAgency(cleaner) ?? (siteParts && usesCleaner ? facts.cleaner : undefined);
  const usesRoad = chosen.some(part => ['storm_drain', 'road_damage', 'road_dug'].includes(part)) || (usesWater && water === 'rainwater');
  const changedType = firstStart && correctedType !== job.problemType;
  const proof = type === 'submit' || type === 'record_site' || changedType || remaining;
  const needsRoad = type === 'record_road' || (type === 'pass' && job.roadTypeNeededAtCheck && !remaining)
    || (siteParts && usesRoad && !facts.roadType);
  const asksDigging = type === 'submit' && job.roadDigAnswerNeeded;
  const needsReason = type === 'fail';
  const checkbox = type === 'record_site' || remaining ? 'I inspected the asset on site' : 'The work area and result were checked';
  const needsFinding = asksFinding && !correctedType;
  const disabled = busy || processing || (needsEnd && !roadEnd) || needsFinding || (needsReason && !reason.trim()) || (needsRoad && !roadType) || (asksDigging && roadDug === undefined)
    || (type === 'record_site' && sign.trim() !== '' && !toAgency(sign))
    || (multiple && parts.length < 2) || (remaining && parts.length < 1) || (wholeCheck && wholeFixed === undefined)
    || (siteParts && ((usesWater && !water) || (usesCleaner && !cleanerAgency)))
    || (asksCleaner && cleaner.trim() !== '' && !toAgency(cleaner))
    || (proof && (!note.trim() || (!changedType && !check) || (!photo && !sample)));

  const editor = useRef<HTMLFormElement>(null);
  useEffect(() => { editor.current?.focus(); }, []);
  return <form className="stack desk-editor" ref={editor} tabIndex={-1} onChange={clear} onSubmit={event => {
    event.preventDefault();
    if (disabled) return;
    save({
      reason: reason || undefined,
      correctedType: !multiple && asksFinding ? correctedType : undefined,
      roadAnswer: type === 'start' ? { status: roadStatus, endsAt: needsEnd ? roadEnd + '+05:30' : undefined } : undefined,
      roadOpenAgain: asksReopening && roadOpenAgain ? true : undefined,
      parts: multiple || remaining ? parts : undefined, wholeFixed: wholeCheck ? wholeFixed : undefined,
      roadType, signAgency: multiple || remaining ? undefined : toAgency(sign),
      waterSource: (type === 'record_site' || remaining) && usesWater ? water : undefined,
      cleanedBy: (type === 'record_site' || remaining) && usesCleaner ? cleanerAgency : undefined,
      proof: proof ? { note, photo: sample ? 'sample-placeholder' : '', checklist: changedType ? [] : [checkbox], roadDug: asksDigging ? roadDug : undefined } : undefined,
    }, sample ? undefined : photo ?? undefined);
  }}>
    <h3>{actionLabels[type]}</h3>
    <fieldset disabled={busy} className="stack">
      <legend>{proof ? 'Proof details' : 'Action details'}</legend>
      {needsReason && <label>Reason<textarea required maxLength={2000} value={reason}
        onChange={event => setReason(event.target.value)} /></label>}
      {asksFinding && <label>What did you find on site?
          <select required value={correctedType} disabled={!job.firstJob && !job.linked} onChange={event => setCorrectedType(event.target.value)}>
            {job.problemType === 'something_else' && <option value="">Choose what you found</option>}
            {job.rulesVersion === 2 && <option value="multiple">More than one part is broken</option>}
            {problemTypes.map(item => <option value={item.id} key={item.id}>{item.name_en}</option>)}
          </select>
        </label>}
      {type === 'start' && <label>Is the road open while you work?
        <select value={roadStatus} onChange={event => setRoadStatus(event.target.value as RoadStatus)}>
          <option value="open">Open</option>
          <option value="partial">Partly closed</option>
          <option value="closed">Closed</option>
        </select>
      </label>}
      {needsEnd && <label>Until when? (Delhi time)
        <input type="datetime-local" required value={roadEnd} onChange={event => setRoadEnd(event.target.value)} />
      </label>}
      {asksReopening && <label className="check"><input type="checkbox" checked={roadOpenAgain}
        onChange={event => setRoadOpenAgain(event.target.checked)} />The road is open again</label>}
      {wholeCheck && <>
        {(wholeCheck.words || entry.reportPhoto) && <h4>From the citizen</h4>}
        {wholeCheck.words && <p>{wholeCheck.words}</p>}
        {entry.reportPhoto && <img className="photo" src={entry.reportPhoto} alt="Original report photo" />}
        {wholeCheck.foundParts.length > 0 && <p>Parts found · {wholeCheck.foundParts.map(problemName).join(', ')}</p>}
        <ul>{wholeCheck.jobs.map(item => <li key={item.id}>{item.kind} · {item.agency ?? 'Inspector'} · {jobLabels[item.status]}</li>)}</ul>
        <label>Is the whole problem in this report fixed?
          <select required value={wholeFixed === undefined ? '' : String(wholeFixed)}
            onChange={event => setWholeFixed(event.target.value === '' ? undefined : event.target.value === 'true')}>
            <option value="">Choose Yes or No</option>
            <option value="true">Yes, nothing is left</option>
            <option value="false">No, something is left</option>
          </select>
        </label>
      </>}
      {(multiple || remaining) && <PartChoices parts={parts} setParts={setParts} ordered={siteParts} />}
      {(needsRoad || (!multiple && type === 'record_site' && ['storm_drain', 'road_damage', 'road_dug', 'sewer', 'water_leak', 'cover', 'waterlogging'].includes(correctedType))) &&
        <label>What kind of road is it?
          <select value={roadType ?? ''} required={needsRoad} onChange={event => setRoadType(toRoadType(event.target.value))}>
            <option value="">{needsRoad ? 'Choose the kind of road' : 'I’m not sure'}</option>
            <option value="colony">Colony road</option>
            <option value="pwd">PWD road</option>
          </select>
          <small>Road type helps the demo match the road owner.</small>
        </label>}
      {asksWater && <label>
        {correctedType === 'cover' ? 'Is there sewage or rainwater under it?' : 'What is the water source?'}
        <select value={waterSource} onChange={event => setWaterSource(event.target.value)}>
          <option value="">I’m not sure</option>
          <option value="rainwater">Rainwater</option>
          <option value="sewage">Sewage</option>
          <option value="pipe">Water from a pipe</option>
        </select>
      </label>}
      {asksCleaner && <label>{siteParts ? 'Who cleaned the sewer or drain?' : 'Agency shown as the cleaner on a sign or record (optional)'}
        <input value={cleaner} maxLength={40} onChange={event => setCleaner(event.target.value)} />
      </label>}
      {type === 'record_site' && !multiple && <>
        <label>Agency shown on a sign or record (optional)
          <input value={sign} maxLength={40} onChange={event => setSign(event.target.value)} />
        </label>
        {sign.trim() !== '' && !toAgency(sign) && <p>Enter MCD, DJB or PWD as shown on the sign or record.</p>}
      </>}
      {asksDigging && <label>Was the road dug up for this work?
        <select required value={roadDug === undefined ? '' : String(roadDug)}
          onChange={event => setRoadDug(event.target.value === '' ? undefined : event.target.value === 'true')}>
          <option value="">Choose Yes or No</option>
          <option value="true">Yes</option>
          <option value="false">No</option>
        </select>
      </label>}
      {proof && <>
        <label>Proof note<textarea required maxLength={2000} value={note} onChange={event => setNote(event.target.value)} /></label>
        {!changedType && <label className="check"><input type="checkbox" checked={check} onChange={event => setCheck(event.target.checked)} />{checkbox}</label>}
        {seed && <label className="check"><input type="checkbox" checked={sample} disabled={processing}
          onChange={event => setSample(event.target.checked)} />Use sample picture</label>}
        {sample ? <img className="photo" src={samplePicture} alt="Fictional illustration of a finished road repair" />
          : <PhotoPicker required value={photo} onChange={value => { clear(); setPhoto(value); }} onBusy={setProcessing} />}
      </>}
    </fieldset>
    {disabled && !busy && <div role="status"><p>Still needed:</p><ul>
      {processing && <li>Wait for the photo to finish processing.</li>}
      {needsEnd && !roadEnd && <li>Give the Delhi date and time when the closure ends.</li>}
      {needsFinding && <li>Choose what you found on site.</li>}
      {needsReason && !reason.trim() && <li>Enter a reason.</li>}
      {needsRoad && !roadType && <li>Choose the kind of road.</li>}
      {asksDigging && roadDug === undefined && <li>Say whether the road was dug up.</li>}
      {wholeCheck && wholeFixed === undefined && <li>Say whether the whole problem is fixed.</li>}
      {multiple && parts.length < 2 && <li>Choose at least two parts.</li>}
      {remaining && parts.length < 1 && <li>Choose the parts still needing work.</li>}
      {siteParts && usesWater && !water && <li>Choose the water source.</li>}
      {siteParts && usesCleaner && !cleanerAgency && <li>Enter who cleaned the drain.</li>}
      {asksCleaner && cleaner.trim() !== '' && !toAgency(cleaner) && <li>Enter MCD, DJB or PWD as the cleaner.</li>}
      {type === 'record_site' && sign.trim() !== '' && !toAgency(sign) && <li>Enter MCD, DJB or PWD for the sign.</li>}
      {proof && !note.trim() && <li>Enter a proof note.</li>}
      {proof && !changedType && !check && <li>Tick the inspection checkbox.</li>}
      {proof && !photo && !sample && <li>Add a photo or choose the sample picture if available.</li>}
    </ul></div>}
    <div className="actions">
      <button type="submit" disabled={disabled}>{busy ? 'Saving…' : 'Confirm ' + actionLabels[type].toLowerCase()}</button>
      <button type="button" className="quiet" disabled={busy || processing} onClick={close}>Cancel</button>
    </div>
  </form>;
}
