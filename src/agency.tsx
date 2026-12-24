import { dateLabel } from './demo-date';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { backend } from './backend';
import type { Action } from './domain/handover';
import type { Desk as DeskId, DeskView } from './domain/side-views';
import { toAgency, toRoadType, type RoadType } from './domain/ownership';
import samplePicture from './assets/sample-proof.png';
import { useDemo } from './frame';
import { desks, readSide } from './demo-side';
import { PhotoPicker, usePhotoUpload } from './photos';
import { jobLabels, ProofView } from './project-ui';
import { RemoteError, useCommand, useResource } from './remote';
import { PublicHistory } from './timeline';
import { problemName, problemTypes } from './suggest';

const actionLabels = {
  accept: 'Accept', start: 'Start work', submit: 'Submit proof',
  pass: 'Pass check', fail: 'Send back', record_site: 'Record site check', record_road: 'Record road type',
};
type DeskAction = keyof typeof actionLabels;
type Job = DeskView['job'];
const groups = ['Offered', 'Active', 'Waiting', 'Late', 'Done'] as const;

function group(job: Job) {
  if (job.status === 'done') return 'Done';
  if (job.late) return 'Late';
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
  const result = useResource(desk + day + (jobId ?? ''), async () => {
    if (!jobId) return backend.desk(desk, day);
    const job = await backend.job(desk, jobId, day);
    return job ? [job] : null;
  });
  const entries = result.data;

  function saved(reply: Awaited<ReturnType<typeof backend.action>>) {
    setNotice(reply.nextStep);
    if (jobId && !reply.view) setCompleted(true);
    result.reload();
  }

  if (jobId && completed) return <section className="stack"><h1>Job updated</h1>
    <p className="notice" role="status">{notice}</p>
    <Link to="/agency/$desk" params={{ desk }}>Back to desk</Link></section>;

  if (jobId && entries === null) return <section><h1>Job not found</h1>
    <Link to="/agency/$desk" params={{ desk }}>Back to desk</Link></section>;

  return <section className="stack">
    <div><p className="small muted">Demo role · {desks[desk]}</p><h1>Agency desk</h1></div>
    {notice && <p className="notice" role="status">{notice}</p>}
    {result.loading && <p role="status">Loading desk…</p>}
    <RemoteError error={result.error} retry={result.reload} />
    {entries && (jobId ? entries.map(entry => <DeskJob key={entry.job.id} entry={entry} desk={desk} day={day} onSaved={saved} detailed />)
      : groups.map(name => {
        const items = entries.filter(({ job }) => group(job) === name);
        return <section className="stack" key={name}>
          <h2>{name} <span className="muted">({items.length})</span></h2>
          {items.length ? items.map(entry => <DeskJob key={entry.job.id} entry={entry} desk={desk} day={day}
            onSaved={saved} />) : <p className="small muted">No {name.toLowerCase()} jobs.</p>}
        </section>;
      }))}
  </section>;
}

function DeskJob({ entry, desk, day, onSaved, detailed = false }: {
  entry: DeskView; desk: DeskId; day: string; onSaved: (reply: Awaited<ReturnType<typeof backend.action>>) => void; detailed?: boolean;
}) {
  const { job, actions, staff, escalation, facts } = entry;
  const [editor, setEditor] = useState<DeskAction>();
  const action = useCommand<Awaited<ReturnType<typeof backend.action>>>();
  const upload = usePhotoUpload();
  const firstStart = job.status === 'accepted' && job.firstJob;
  const direct = (type: DeskAction) => type === 'accept' || (type === 'start' && !firstStart) || (type === 'pass' && !job.roadTypeNeededAtCheck);
  const primary = actions[0];

  function save(type: DeskAction, extra: Omit<Action, 'id' | 'type' | 'actor' | 'jobId'> = {}, photo?: Blob) {
    void action.run(async id => {
      if (photo && extra.proof) extra = { ...extra, proof: { ...extra.proof, photo: await upload(photo) } };
      return backend.action(entry.projectId, day, { ...extra, id, type, actor: desks[desk], jobId: job.id });
    }, reply => { setEditor(undefined); onSaved(reply); });
  }

  return <article className="card stack">
    <div><p className="small muted">{entry.sample ? entry.sample + ' · ' : ''}{entry.road}</p>
      <h3 className="capitalize">{job.kind}</h3>
      <p>{job.agency ?? 'Agency to be identified'} · <strong>{jobLabels[job.status]}</strong>{job.late && ' · Late'}</p>
      {job.dueDay && <p>Due {dateLabel(job.dueDay)}</p>}
      {job.ownership === 'not_confirmed' && <p>Ownership unconfirmed</p>}
      {(job.roadOwnerNeeded || job.roadTypeNeededAtCheck) && <p>Road type needed</p>}
      {job.missingFact && <p>{job.missingFact}</p>}
      {desk === 'inspector' && job.inspectionAgencies.length > 0 && <p>Possible agencies · {job.inspectionAgencies.join(' and ')}</p>}
      {desk !== 'inspector' && <p>{staff ? <>{staff.name} · {staff.post} · {staff.contact}</>
        : 'No fictional staff member is assigned yet.'}</p>}
      {escalation && <p>{job.late ? 'Escalates to ' : 'Escalation contact · '}{escalation.name} · {escalation.post} · {escalation.contact}</p>}
      {!detailed && <Link to="/agency/$desk/jobs/$jobId" params={{ desk, jobId: job.id }}>Open job</Link>}
    </div>
    <details className="card" open={detailed || undefined}>
      <summary>Job details</summary>
      <p>{problemName(job.problemType)}</p><p>{entry.reason}</p>
      {facts.roadType && <p>{facts.roadType === 'pwd' ? 'PWD road' : 'Colony road'}</p>}
      {facts.cleaner && <p>Who cleaned the drain · {facts.cleaner}</p>}
      {facts.sign && <p>Agency named on a sign or record · {facts.sign}</p>}
      {facts.waterSource && <p>Water source · {facts.waterSource}</p>}
      {facts.coverShape && <p>Cover shape · {facts.coverShape}</p>}
      {entry.location && <p>{entry.exactLocation ? 'Confirmed pin' : 'Approximate location'} · {entry.location.lat}, {entry.location.lon}</p>}
      {entry.reportPhoto && <img className="photo" src={entry.reportPhoto} alt="Photo attached to the original report" />}
      {entry.citizenReason && <p>Citizen’s reason · {entry.citizenReason}</p>}
      <PublicHistory events={entry.history} />
    </details>
    {entry.proof && <ProofView proof={entry.proof} />}
    {entry.proof?.roadDug !== undefined && <p>Was the road dug up for this work? {entry.proof.roadDug ? 'Yes' : 'No'}</p>}
    <RemoteError error={action.error} />
    {editor ? <DeskEditor type={editor} seed={Boolean(entry.sample)} job={job} busy={action.busy}
      clear={action.clear} close={() => { action.clear(); setEditor(undefined); }} save={(extra, photo) => save(editor, extra, photo)} />
      : <div className="actions">{actions.map(type => <button type="button" key={type} disabled={action.busy}
        className={type === primary ? '' : 'quiet'} onClick={() => {
          if (direct(type)) save(type);
          else { action.clear(); setEditor(type); }
        }}>{actionLabels[type]}</button>)}</div>}
  </article>;
}

type ActionFields = Omit<Action, 'id' | 'type' | 'actor' | 'jobId'>;
function DeskEditor({ type, seed, job, busy, save, clear, close }: {
  type: DeskAction; seed: boolean; job: Job; busy: boolean;
  save: (extra: ActionFields, photo?: Blob) => void; clear: () => void; close: () => void;
}) {
  const [reason, setReason] = useState('');
  const [correctedType, setCorrectedType] = useState<string>(job.problemType);
  const [roadType, setRoadType] = useState<RoadType>();
  const [sign, setSign] = useState('');
  const [cleaner, setCleaner] = useState('');
  const [note, setNote] = useState('');
  const [roadDug, setRoadDug] = useState<boolean>();
  const [waterSource, setWaterSource] = useState('');
  const [check, setCheck] = useState(false);
  const [sample, setSample] = useState(false);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [processing, setProcessing] = useState(false);
  const changedType = type === 'start' && correctedType !== job.problemType;
  const proof = type === 'submit' || type === 'record_site' || changedType;
  const needsRoad = type === 'record_road' || (type === 'pass' && job.roadTypeNeededAtCheck);
  const asksDigging = type === 'submit' && job.roadDigAnswerNeeded;
  const needsReason = type === 'fail';
  const checkbox = type === 'record_site' ? 'I inspected the asset on site' : 'The work area and result were checked';
  const disabled = busy || processing || (needsReason && !reason.trim()) || (needsRoad && !roadType) || (asksDigging && roadDug === undefined)
    || (type === 'record_site' && sign.trim() !== '' && !toAgency(sign))
    || (type === 'record_site' && correctedType === 'silt' && cleaner.trim() !== '' && !toAgency(cleaner))
    || (proof && (!note.trim() || (!changedType && !check) || (!photo && !sample)));

  return <form className="stack" onChange={clear} onSubmit={event => {
    event.preventDefault();
    if (disabled) return;
    save({
      reason: reason || undefined,
      correctedType: type === 'record_site' || type === 'start' ? correctedType : undefined, roadType, signAgency: toAgency(sign), waterSource: waterSource || undefined,
      cleanedBy: type === 'record_site' && correctedType === 'silt' ? toAgency(cleaner) : undefined,
      proof: proof ? { note, photo: sample ? 'sample-placeholder' : '', checklist: changedType ? [] : [checkbox], roadDug: asksDigging ? roadDug : undefined } : undefined,
    }, sample ? undefined : photo ?? undefined);
  }}>
    <h3>{actionLabels[type]}</h3>
    <fieldset disabled={busy} className="stack">
      <legend>{proof ? 'Proof details' : 'Action details'}</legend>
      {needsReason && <label>Reason<textarea required maxLength={2000} value={reason}
        onChange={event => setReason(event.target.value)} /></label>}
      {(type === 'start' || type === 'record_site') && <label>What did you find on site?
          <select value={correctedType} disabled={!job.firstJob} onChange={event => setCorrectedType(event.target.value)}>
            {problemTypes.map(item => <option value={item.id} key={item.id}>{item.name_en}</option>)}
          </select>
        </label>}
      {(needsRoad || (type === 'record_site' && ['storm_drain', 'road_damage', 'road_dug', 'sewer', 'water_leak', 'cover', 'waterlogging'].includes(correctedType))) &&
        <label>What kind of road is it?
          <select value={roadType ?? ''} required={needsRoad} onChange={event => setRoadType(toRoadType(event.target.value))}>
            <option value="">{needsRoad ? 'Choose the kind of road' : 'I’m not sure'}</option>
            <option value="colony">Colony road</option>
            <option value="pwd">PWD road</option>
          </select>
          <small>Road type is an unverified ownership clue.</small>
        </label>}
      {type === 'record_site' && ['cover', 'waterlogging'].includes(correctedType) && <label>
        {correctedType === 'cover' ? 'Is there sewage or rainwater under it?' : 'What is the water source?'}
        <select value={waterSource} onChange={event => setWaterSource(event.target.value)}>
          <option value="">I’m not sure</option>
          <option value="rainwater">Rainwater</option>
          <option value="sewage">Sewage</option>
          <option value="pipe">Water from a pipe</option>
        </select>
      </label>}
      {type === 'record_site' && correctedType === 'silt' && <label>Agency shown as the cleaner on a sign or record (optional)
        <input value={cleaner} maxLength={40} onChange={event => setCleaner(event.target.value)} />
      </label>}
      {type === 'record_site' && <>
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
    <div className="actions">
      <button type="submit" disabled={disabled}>{busy ? 'Saving…' : 'Confirm ' + actionLabels[type].toLowerCase()}</button>
      <button type="button" className="quiet" disabled={busy || processing} onClick={close}>Cancel</button>
    </div>
  </form>;
}
