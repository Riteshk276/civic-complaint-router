import { dateLabel } from './demo-date';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { backend, type PrivateProject, type ProjectState } from './backend';
import { applyAction, projectState, type Action } from './domain/handover';
import { pickStaff, staffById, toAgency, toRoadType, type RoadType } from './domain/ownership';
import samplePicture from './assets/sample-proof.png';
import { useDemo } from './frame';
import { readSide } from './demo-side';
import { PhotoPicker, usePhotoUpload } from './photos';
import { jobLabels, ProofView, type Job } from './project-ui';
import { RemoteError, useCommand, useResource } from './remote';
import { problemTypes } from './suggest';

const actionLabels = {
  accept: 'Accept', start: 'Start work', submit: 'Submit proof',
  pass: 'Pass check', fail: 'Send back', record_site: 'Record site check', record_road: 'Record road type',
};
type DeskAction = keyof typeof actionLabels;
type Actor = Exclude<Action['actor'], 'Citizen'>;
type Entry = { project: PrivateProject; job: Job; actions: DeskAction[] };

const groups = ['Offered', 'Active', 'Waiting', 'Late'] as const;
function group(job: Job) {
  if (job.late) return 'Late';
  if (job.status === 'offered') return 'Offered';
  if (['waiting', 'submitted', 'joint_inspection', 'site_check'].includes(job.status)) return 'Waiting';
  return 'Active';
}

function jobActions(project: PrivateProject, job: Job, day: string, actor: Actor): DeskAction[] {
  const types: DeskAction[] = actor === 'Inspector'
    ? ['pass', 'fail', 'record_site', 'record_road']
    : ['accept', 'start', 'submit'];
  // Ask the same domain transition function the server uses which controls are available.
  return types.filter(type => applyAction(project.history, {
    id: 'desk-preview', type, actor, jobId: job.id,
    roadType: (type === 'pass' && job.roadTypeNeededAtCheck) || type === 'record_road' ? 'colony' : undefined,
    correctedType: type === 'record_site' || (type === 'start' && job.status === 'accepted' && !job.dependsOn.length)
      ? job.problemType : undefined,
    reason: 'Preview', proof: { note: 'Preview', photo: 'Preview', checklist: ['Preview'] },
  }, day).ok);
}

export function AgencyDesk({ jobId }: { jobId?: string }) {
  const { role, day } = useDemo();
  if (role === 'Citizen') return null;
  return <Desk key={role} actor={role} day={day} jobId={jobId} />;
}

function Desk({ actor, day, jobId }: { actor: Actor; day: string; jobId?: string }) {
  const [notice, setNotice] = useState('');
  const result = useResource('agency-desk', async () => {
    const list = await backend.list();
    return (await Promise.all(list.map(project => backend.project(project.id)))).filter(project => project !== null);
  });
  const entries = result.data?.flatMap(project => projectState(project.history, day).jobs.flatMap(job => {
    if (job.status === 'done' || (jobId && job.id !== jobId)) return [];
    const actions = jobActions(project, job, day, actor);
    const visible = actor === 'Inspector' ? actions.length > 0 || job.status === 'site_check'
      : job.agency === actor || (job.status === 'joint_inspection' && job.inspectionAgencies.includes(actor));
    return visible ? [{ project, job, actions }] : [];
  }));

  function changed(before: PrivateProject, type: DeskAction, state: ProjectState) {
    const earlier = projectState(before.history, day);
    const next = state.jobs.filter(job => job.status === 'offered' && !earlier.jobs.some(previous =>
      previous.id === job.id && previous.status === 'offered' && previous.agency === job.agency));
    if (type === 'pass') {
      setNotice(next.length ? 'Check passed. Now offered: ' + next.map(job => job.kind + ' to ' + job.agency).join(', ') + '.'
        : state.status === 'awaiting_citizen' ? 'Check passed. The citizen can now confirm the repair.'
          : 'Check passed. No new agency job opened yet.');
    } else if (type === 'start' && next.length) {
      setNotice('Sent on automatically to ' + next[0].agency + '.');
    } else if (type === 'start' && state.jobs.some(job => job.status === 'site_check')) {
      setNotice('Site check by the inspector.');
    } else if (type === 'record_site') {
      setNotice(next.length ? 'Site check saved. Job offered to ' + next[0].agency + '.'
        : 'Site check saved. More information is needed.');
    } else {
      setNotice(actionLabels[type] + ' saved.');
    }
    result.reload();
  }

  if (jobId && entries && !entries.length) return <section><h1>Job not found</h1></section>;

  return <section className="stack">
    <div><p className="small muted">Demo role · {actor}</p><h1>Agency desk</h1></div>
    {notice && <p className="notice" role="status">{notice}</p>}
    {result.loading && <p role="status">Loading desk…</p>}
    <RemoteError error={result.error} retry={result.reload} />
    {entries && groups.map(name => {
      const items = entries.filter(({ job }) => group(job) === name);
      return <section className="stack" key={name}>
        <h2>{name} <span className="muted">({items.length})</span></h2>
        {items.length ? items.map(entry => <DeskJob key={actor + entry.job.id} entry={entry} actor={actor} day={day}
          onSaved={(type, state) => changed(entry.project, type, state)} />) : <p className="small muted">No {name.toLowerCase()} jobs.</p>}
      </section>;
    })}
  </section>;
}

function DeskJob({ entry, actor, day, onSaved }: {
  entry: Entry; actor: Actor; day: string; onSaved: (type: DeskAction, state: ProjectState) => void;
}) {
  const { project, job, actions } = entry;
  const desk = readSide();
  const [editor, setEditor] = useState<DeskAction>();
  const action = useCommand<{ state: ProjectState }>();
  const created = project.history[0];
  const ward = created.type === 'created' ? created.details.ward : null;
  const inspector = actor === 'Inspector' && ward ? pickStaff('Independent', 'inspection', job.problemType, ward) : null;
  const staff = inspector ?? staffById(job.staffId);
  const escalated = staffById(job.escalatedTo);
  const upload = usePhotoUpload();
  const firstStart = job.status === 'accepted' && job.dependsOn.length === 0;
  const direct = (type: DeskAction) => type === 'accept' || (type === 'start' && !firstStart) || (type === 'pass' && !job.roadTypeNeededAtCheck);
  const primary = actions[0];

  function save(type: DeskAction, extra: Omit<Action, 'id' | 'type' | 'actor' | 'jobId'> = {}, photo?: Blob) {
    void action.run(async id => {
      if (photo && extra.proof) extra = { ...extra, proof: { ...extra.proof, photo: await upload(photo) } };
      return backend.action(project.id, day, { ...extra, id, type, actor, jobId: job.id });
    }, ({ state }) => { setEditor(undefined); onSaved(type, state); });
  }

  return <article className="card stack">
    <div><p className="small muted">{project.seed_key ? project.seed_key + ' · ' : ''}{project.road}</p>
      <h3 className="capitalize">{job.kind}</h3>
      <p>{job.agency ?? 'Agency to be identified'} · <strong>{jobLabels[job.status]}</strong>{job.late && ' · Late'}</p>
      {job.dueDay && <p>Due {dateLabel(job.dueDay)}</p>}
      {job.ownership === 'not_confirmed' && <p>Ownership unconfirmed</p>}
      {(job.roadOwnerNeeded || job.roadTypeNeededAtCheck) && <p>Road type needed</p>}
      {job.missingFact && <p>{job.missingFact}</p>}
      {job.status === 'site_check' && <p>Possible agencies · {job.inspectionAgencies.join(' and ')}</p>}
      {job.status === 'joint_inspection' && <p>With {job.inspectionAgencies.join(' and ')}</p>}
      <p>{staff ? <>{staff.name} · {staff.post} · {staff.demo_contact_code}</> : 'No fictional staff member is assigned yet.'}</p>
      {job.late && <p>{escalated ? <>Escalates to {escalated.name} · {escalated.post} · {escalated.demo_contact_code}</>
        : 'No escalation contact is assigned.'}</p>}
      {desk && desk !== 'citizen' && <Link to="/agency/$desk/jobs/$jobId" params={{ desk, jobId: job.id }}>Open job</Link>}
    </div>
    {actor === 'Inspector' && job.proof && <ProofView proof={job.proof} seed={Boolean(project.seed_key)} />}
    <RemoteError error={action.error} />
    {editor ? <DeskEditor type={editor} seed={Boolean(project.seed_key)} job={job} busy={action.busy}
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
  const [check, setCheck] = useState(false);
  const [sample, setSample] = useState(false);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [processing, setProcessing] = useState(false);
  const changedType = type === 'start' && correctedType !== job.problemType;
  const proof = type === 'submit' || type === 'record_site' || changedType;
  const needsRoad = type === 'record_road' || (type === 'pass' && job.roadTypeNeededAtCheck);
  const needsReason = type === 'fail';
  const checkbox = type === 'record_site' ? 'I inspected the asset on site' : 'The work area and result were checked';
  const disabled = busy || processing || (needsReason && !reason.trim()) || (needsRoad && !roadType)
    || (type === 'record_site' && sign.trim() !== '' && !toAgency(sign))
    || (type === 'record_site' && correctedType === 'silt' && cleaner.trim() !== '' && !toAgency(cleaner))
    || (proof && (!note.trim() || (!changedType && !check) || (!photo && !sample)));

  return <form className="stack" onChange={clear} onSubmit={event => {
    event.preventDefault();
    if (disabled) return;
    save({
      reason: reason || undefined,
      correctedType: type === 'record_site' || type === 'start' ? correctedType : undefined, roadType, signAgency: toAgency(sign),
      cleanedBy: type === 'record_site' && correctedType === 'silt' ? toAgency(cleaner) : undefined,
      proof: proof ? { note, photo: sample ? 'sample-placeholder' : '', checklist: changedType ? [] : [checkbox] } : undefined,
    }, sample ? undefined : photo ?? undefined);
  }}>
    <h3>{actionLabels[type]}</h3>
    <fieldset disabled={busy} className="stack">
      <legend>{proof ? 'Proof details' : 'Action details'}</legend>
      {needsReason && <label>Reason<textarea required maxLength={2000} value={reason}
        onChange={event => setReason(event.target.value)} /></label>}
      {(type === 'start' || type === 'record_site') && <label>What did you find on site?
          <select value={correctedType} disabled={job.dependsOn.length > 0} onChange={event => setCorrectedType(event.target.value)}>
            {problemTypes.map(item => <option value={item.id} key={item.id}>{item.name_en}</option>)}
          </select>
        </label>}
      {(needsRoad || (type === 'record_site' && ['storm_drain', 'road_damage', 'road_dug', 'sewer', 'water_leak'].includes(correctedType))) &&
        <label>What kind of road is it?
          <select value={roadType ?? ''} required={needsRoad} onChange={event => setRoadType(toRoadType(event.target.value))}>
            <option value="">{needsRoad ? 'Choose the kind of road' : 'I’m not sure'}</option>
            <option value="colony">Colony road</option>
            <option value="pwd">PWD road</option>
          </select>
          <small>Road type is an unverified ownership clue.</small>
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
