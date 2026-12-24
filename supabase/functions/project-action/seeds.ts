import seeds from '../../../data/seed-projects.json' with { type: 'json' };
import { applyAction, createProject, type Action, type ProjectHistory } from '../../../src/domain/handover.ts';
import { toAgency } from '../../../src/domain/ownership.ts';
import { locate, roundPin } from '../_shared/location.ts';
import { demoDay } from './input.ts';

export interface NewProject {
  id: string;
  road: string;
  seedKey?: string;
  requestId: string;
  location: ReturnType<typeof roundPin>;
  pin: ReturnType<typeof roundPin>;
  history: ProjectHistory;
  problemType: string;
  text: string;
  photoPath?: string | null;
  answers: unknown;
}

const seedActionTypes = {
  job_accepted: 'accept', job_started: 'start', proof_submitted: 'submit',
  check_failed: 'fail', check_passed: 'pass', citizen_confirmed: 'fixed',
} as const;

const newestSeedDay = seeds.flatMap(seed => seed.events.map(event => event.day)).sort().at(-1)!;

export function demoProjects(today = demoDay()): NewProject[] {
  const offset = Date.parse(today) - Date.parse(newestSeedDay);
  const shift = (day: string) => new Date(Date.parse(day) + offset).toISOString().slice(0, 10);
  return seeds.map(seed => {
    const id = crypto.randomUUID();
    const pin = seed.location;
    const { coverage, ward } = locate(pin, true);
    const clues = {
      coverage, problem_type: seed.problem_type, asset_id: seed.id, road_type: seed.road_type,
      follow_up: seed.problem_type === 'waterlogging' ? {} : undefined,
    };
    const firstDay = seed.events.find(event => event.type === 'job_offered' || event.type === 'site_check_requested')?.day ?? seed.events[0].day;
    let history = createProject({
      id, road: seed.road, ward, report: clues, roadOwner: toAgency(seed.road_owner),
      restoration: seed.restoration === 'digging_agency' ? 'digging_agency' : 'road_owner',
    }, shift(firstDay));
    for (const event of seed.events) {
      if (!Object.hasOwn(seedActionTypes, event.type)) continue;
      const actor = event.agency === 'Inspector' ? 'Inspector'
        : event.type === 'citizen_confirmed' ? 'Citizen' : toAgency(event.agency);
      if (!actor) throw new Error('Seed action has no supported actor.');
      const action: Action = {
        id: event.id, type: seedActionTypes[event.type as keyof typeof seedActionTypes], actor,
        jobId: event.job_id ? id + event.job_id.slice(seed.id.length) : undefined,
        correctedType: event.type === 'job_started' && event.job_id?.endsWith('-J1') ? seed.problem_type : undefined,
        wholeFixed: event.type === 'check_passed' ? true : undefined,
        proof: 'proof' in event ? event.proof : undefined,
        reason: 'reason' in event ? event.reason : undefined,
      };
      const next = applyAction(history, action, shift(event.day));
      if (!next.ok) throw new Error('Seed ' + seed.id + ': ' + next.reason);
      history = next.history;
    }
    return { id, seedKey: seed.id, requestId: crypto.randomUUID(), road: seed.road, pin,
      location: roundPin(pin), history, problemType: seed.problem_type, text: seed.citizen_words ?? '', answers: clues };
  });
}
