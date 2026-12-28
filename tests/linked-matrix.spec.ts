import { test, expect } from '@playwright/test';
import cases from '../src/report-intake.practice.json' with { type:'json' };
import { fakeBackend } from './fake-backend';

test('practice sentences and every road or outlet answer in browser and saved result', async ({ page }) => {
 test.setTimeout(180_000);
 await fakeBackend(page); await page.goto('/');
 await page.getByRole('button',{name:'Citizen',exact:true}).click();
 const result = await page.evaluate(async (all) => {
  const load = new Function('path', 'return import(path)');
  const intakeModule = await load('/src/report-intake.ts');
  const backendModule = await load('/src/backend.ts');
  const roadValues = ['main_road','inner_road','pwd',''];
  const outletValues = ['side','middle','both',''];
  const problems: string[] = [];
  let count = 0;
  for (const [group, sentences] of Object.entries(all)) for (const words of sentences) {
   const values = group === 'covers' ? outletValues : roadValues;
   for (const value of values) {
    const answers = group === 'covers' ? { road:'pwd', outlet:value } : { road:value };
    const parsed = intakeModule.reportIntake(words, null, answers);
    const next = intakeModule.nextReportQuestion(intakeModule.reportIntake(words, null, {}));
    if (group === 'singles' && parsed.pair) problems.push(`single paired: ${words} ${value}`);
    if (group === 'separate' && (parsed.pair || next?.id !== 'first')) problems.push(`separate not asked: ${words} ${value}`);
    if (group === 'linked' && (!parsed.pair || parsed.pair[1] !== 'road_damage')) problems.push(`linked missing: ${words} ${value}`);
    if (group === 'covers' && (!parsed.pair || parsed.pair[1] !== 'storm_drain')) problems.push(`covers missing: ${words} ${value}`);
    const chosen = group === 'separate' ? { ...answers, first:'0' } : answers;
    const selected = intakeModule.reportIntake(words, null, chosen);
    const confirmation = { answers:chosen, rejected:0, summaryConfirmed:true };
    const decision = intakeModule.decideReportIntake(selected, confirmation);
    try {
     const saved = await backendModule.backend.create(crypto.randomUUID(), '2026-12-28', {
      text:words, pin:{lat:28.6139,lon:77.209}, pinConfirmed:true, photoPath:'fictional',
      ...selected.facts, coverage:'inside', problem_type:selected.type ?? 'something_else', follow_up:{},
      intake:{...confirmation, inspectRequested:decision.kind === 'inspect'},
     });
     const jobs = saved.view.timeline.jobs;
     if ((group === 'singles' || group === 'separate') && jobs.some((j: {kind:string}) => j.kind === 'road rebuilding') && group === 'singles') problems.push(`single road job: ${words} ${value}`);
     if (group === 'separate' && jobs.length > 1) problems.push(`separate linked jobs: ${words} ${value}`);
     if (group === 'linked' && (decision.kind === 'linked' ? jobs.length !== 2 : jobs[0]?.status !== 'site_check')) problems.push(`linked saved mismatch: ${words} ${value}`);
     if (group === 'covers' && (decision.kind === 'linked' ? jobs.length !== 2 : jobs[0]?.status !== 'site_check')) problems.push(`covers saved mismatch: ${words} ${value}`);
    } catch (e) { problems.push(`save failed: ${words} ${value}: ${String(e)}`); }
    count++;
   }
  }
  return { count, problems };
 }, cases);
 expect(result.problems).toEqual([]);
 expect(result.count).toBe(124);
});
