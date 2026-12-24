import {
  buildCitizenSummary, buildCitizenView, buildDeskViews,
  type CitizenView, type DeskView, type ProjectSource, type Side,
} from '../../../src/domain/side-views.ts';
import { readHistory } from '../_shared/history.ts';
import { RequestError, uuid, type ServiceClient } from '../_shared/http.ts';
import { signPhoto } from './photos.ts';

export type SignPhoto = (path: string | null) => Promise<string | null>;

export async function signCitizenView(view: CitizenView, sign: SignPhoto) {
  return {
    ...view,
    report: view.report && { ...view.report, photo: await sign(view.report.photo) },
    passedProof: await Promise.all(view.passedProof.map(async proof => ({ ...proof, photo: await sign(proof.photo) }))),
  };
}

export async function signDeskView(view: DeskView, sign: SignPhoto) {
  return {
    ...view,
    reportPhoto: await sign(view.reportPhoto),
    earlier: view.earlier && await Promise.all(view.earlier.map(async finding => ({
      ...finding, photo: await sign(finding.photo),
    }))),
    proof: view.proof && { ...view.proof, photo: await sign(view.proof.photo) },
  };
}

type ProjectRow = Pick<ProjectSource, 'id' | 'seed_key' | 'public_location' | 'share_token'>;
const projectFields = 'id,seed_key,public_location,share_token';
const reportFields = 'private_text,exact_pin,photo_path,answers';
const jobAddress = /^([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})-J[1-9][0-9]*$/i;

export function missing(side: Side): never {
  throw new RequestError(404, side === 'citizen' ? 'Project not found.' : 'Job not found.');
}

async function loadProject(db: ServiceClient, visitor: string, row: ProjectRow, full: boolean): Promise<ProjectSource | null> {
  const [stored, report] = await Promise.all([
    readHistory(db, row.id, visitor),
    full ? db.from('reports').select(reportFields).eq('visitor_id', visitor).eq('project_id', row.id).maybeSingle() : null,
  ]);
  if (report?.error) throw report.error;
  return stored.events.length ? {
    id: row.id, seed_key: row.seed_key, public_location: row.public_location,
    share_token: row.share_token, history: stored.events, report: report?.data as ProjectSource['report'] ?? null,
  } : null;
}

export async function viewResponse(db: ServiceClient, visitor: string, side: Side, day: string,
  address: { projectId?: unknown; jobId?: unknown } = {}) {
  const { projectId, jobId } = address;
  const detailed = projectId !== undefined || jobId !== undefined;
  if (side === 'citizen' ? jobId !== undefined : projectId !== undefined) return missing(side);
  const id = side === 'citizen' ? projectId : typeof jobId === 'string' ? jobAddress.exec(jobId)?.[1] : undefined;
  if (detailed && !uuid(id)) return missing(side);
  const query = db.from('projects').select(projectFields).eq('visitor_id', visitor);
  const targeted = detailed ? query.eq('id', id) : query;
  const { data, error } = await targeted.order('created_at', { ascending: false }).order('id');
  if (error) throw error;
  const rows = (data as ProjectRow[]).sort((a, b) => Number(Boolean(a.seed_key)) - Number(Boolean(b.seed_key)));
  const projects = (await Promise.all(rows.map(row => loadProject(db, visitor, row, side !== 'citizen' || detailed))))
    .filter(project => project !== null);
  if (side === 'citizen') {
    if (!detailed) return projects.map(project => buildCitizenSummary(project, day));
    const project = projects[0] ?? missing(side);
    return projectReply(project, day, path => signPhoto(db, visitor, path, Boolean(project.seed_key)));
  }
  const jobs = await Promise.all(projects.flatMap(project => buildDeskViews(project, day, side, jobId as string | undefined)
    .map(job => signDeskView(job, path => signPhoto(db, visitor, path, Boolean(project.seed_key))))));
  return detailed ? jobs[0] ?? missing(side) : jobs;
}

export async function mutationProject(db: ServiceClient, visitor: string, id: string, side: Side) {
  const { data, error } = await db.from('projects').select(projectFields)
    .eq('visitor_id', visitor).eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) return missing(side);
  return await loadProject(db, visitor, data as ProjectRow, true) ?? missing(side);
}

function projectReply(project: ProjectSource, day: string, sign: SignPhoto) {
  return signCitizenView(buildCitizenView(project, day), sign);
}

export function mutationView(db: ServiceClient, visitor: string, side: Side, project: ProjectSource, day: string, jobId?: string) {
  const sign = (path: string | null) => signPhoto(db, visitor, path, Boolean(project.seed_key));
  if (side === 'citizen') return projectReply(project, day, sign);
  if (!jobId) return null;
  const [job] = buildDeskViews(project, day, side, jobId);
  return job ? signDeskView(job, sign) : null;
}
