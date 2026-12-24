import knowledge from '../../../data/sorting-knowledge.json' with { type: 'json' };
import { toAgency, toRoadType, type ReportClues } from '../../../src/domain/ownership.ts';
import { isProblemType, type Action } from '../../../src/domain/handover.ts';
import { record, RequestError, uuid } from '../_shared/http.ts';
import { locate, parsePin } from '../_shared/location.ts';
import { reportsLowPressure } from '../../../src/suggest.ts';

const reportTypes = new Set([...knowledge.types.map(problem => problem.id), ...Object.keys(knowledge.notHandled), 'something_else']);
const demoActors = new Map<string, Action['actor']>([
  ['agency-mcd', 'MCD'], ['agency-djb', 'DJB'], ['agency-pwd', 'PWD'], ['inspector', 'Inspector'], ['citizen', 'Citizen'],
]);
const actions = new Set(['accept', 'start', 'submit', 'pass', 'fail', 'fixed', 'not_fixed',
  'record_site', 'record_road']);

export function textField(value: unknown, max: number): string | undefined {
  return typeof value === 'string' ? value.trim().slice(0, max) : undefined;
}

export function demoDay(input?: unknown, now = new Date()): string {
  if (input === undefined) return now.toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' });
  if (typeof input !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(input)) throw new RequestError(400, 'Use an ISO demo day.');
  const timestamp = Date.parse(input + 'T00:00:00Z');
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== input) {
    throw new RequestError(400, 'Use a valid demo day.');
  }
  return input;
}

export function confirmedReport(raw: unknown) {
  const input = record(raw);
  const problemType = textField(input.problem_type, 40);
  if (!problemType || !reportTypes.has(problemType)) throw new RequestError(400, 'Choose a supported problem type.');
  const pin = parsePin(input.pin);
  if (input.pin != null && !pin) throw new RequestError(400, 'Use a valid latitude and longitude.');
  const location = locate(pin, input.pinConfirmed === true);
  const reply = record(input.follow_up);
  const text = textField(input.text, 4000) ?? '';
  const clues: ReportClues = {
    problem_type: problemType,
    ...(problemType === 'no_water' && reportsLowPressure(text) ? { low_pressure: true } : {}),
    coverage: location.coverage,
    area: textField(input.area, 100),
    road_type: textField(input.road_type, 40),
    cover_shape: textField(input.cover_shape, 40),
    cleaned_by: toAgency(input.cleaned_by),
    water_source: textField(input.water_source, 40),
    sign_agency: toAgency(input.sign_agency),
    follow_up: input.follow_up && typeof input.follow_up === 'object' ? {
      agency: toAgency(reply.agency), road_type: textField(reply.road_type, 40),
      cleaned_by: toAgency(reply.cleaned_by),
      water_source: textField(reply.water_source, 40),
    } : undefined,
  };
  return { ...location, pin, problemType, clues,
    text, photoPath: textField(input.photoPath, 256) ?? null };
}

export function decodeAction(raw: unknown, role: unknown): Action {
  const actor = typeof role === 'string' ? demoActors.get(role) : undefined;
  const input = record(raw);
  if (!actor || !uuid(input.id) || typeof input.type !== 'string' || !actions.has(input.type)) {
    throw new RequestError(400, 'Choose a demo role and supply a supported action with a request UUID.');
  }
  if (input.target != null || (input.type === 'start' && (input.signAgency || input.roadType || input.cleanedBy || input.waterSource))) {
    throw new RequestError(400, 'Record only the problem observed on site.');
  }
  const signAgency = toAgency(input.signAgency);
  if (input.type === 'record_site' && input.signAgency && !signAgency) {
    throw new RequestError(400, 'Enter MCD, DJB or PWD only if the name appears on a sign or record.');
  }
  const parts = input.parts;
  if (parts !== undefined && (!['start', 'record_site', 'pass'].includes(input.type)
    || !Array.isArray(parts) || parts.length < (input.type === 'pass' ? 1 : 2) || parts.length > 3
    || new Set(parts).size !== parts.length || !parts.every(isProblemType))) {
    throw new RequestError(400, 'Choose two or three different supported parts.');
  }
  const source = record(input.proof);
  const checklist = Array.isArray(source.checklist) ? source.checklist.slice(0, 30).flatMap(item =>
    typeof item === 'string' ? [item.trim().slice(0, 400)] : []) : [];
  return {
    id: input.id, actor, type: input.type as Action['type'],
    jobId: textField(input.jobId, 80),
    roadType: toRoadType(input.roadType),
    signAgency,
    cleanedBy: toAgency(input.cleanedBy),
    waterSource: ['rainwater', 'sewage', 'pipe'].find(value => value === input.waterSource),
    reason: textField(input.reason, 2000),
    reasonCode: textField(input.reasonCode, 40) as Action['reasonCode'],
    parts: parts as Action['parts'],
    wholeFixed: typeof input.wholeFixed === 'boolean' ? input.wholeFixed : undefined,
    correctedType: textField(input.correctedType, 40),
    proof: input.proof ? { note: textField(source.note, 2000) ?? '',
      photo: textField(source.photo, 256) ?? '', checklist,
      ...(typeof source.roadDug === 'boolean' ? { roadDug: source.roadDug } : {}) } : undefined,
  };
}
