import { expect, it } from 'vitest';
import { singles, separate, linked, covers } from './report-intake.practice.json';
import { decideReportIntake, nextReportQuestion, prepareReportIntake, reportIntake } from './report-intake';
import { createProject, projectState } from './domain/handover';





const roadAnswers = ['main_road', 'inner_road', 'pwd', ''] as const;
const outlets = ['side', 'middle', 'both', ''] as const;
const confirmed = (answers: Record<string,string>) => ({ answers, rejected: 0, summaryConfirmed: true });

for (const words of singles) for (const road of roadAnswers) it(`single: ${words} [${road}]`, () => {
 const answers = { road }; const intake = reportIntake(words, null, answers);
 expect(intake.pair).toBeUndefined();
 const result = prepareReportIntake(words, { coverage:'inside', problem_type:intake.type ?? 'something_else', ...intake.facts }, confirmed(answers), true, true);
 expect(result.decision?.kind).not.toBe('linked');
 if (result.decision) {
  const history = createProject({ id:'matrix', road:'Fictional road', ward:'Demo Ward A', report:{ coverage:'inside', problem_type:intake.type ?? 'something_else', ...intake.facts, follow_up:{} }, intake:result.decision }, '2026-12-28');
  expect(projectState(history,'2026-12-28').jobs.some(job => job.kind === 'road rebuilding')).toBe(false);
 }
});
for (const words of separate) for (const road of roadAnswers) it(`separate: ${words} [${road}]`, () => {
 const intake=reportIntake(words,null,{road});
 expect(intake.pair).toBeUndefined();
 expect(nextReportQuestion(reportIntake(words,null,{}))?.id).toBe('first');
 const result=prepareReportIntake(words,{coverage:'inside',problem_type:intake.type ?? 'something_else',...intake.facts},confirmed({road}),true,true);
 expect(result.decision?.kind).not.toBe('linked');
});
for (const words of linked) for (const road of roadAnswers) it(`linked: ${words} [${road}]`, () => {
 const answers={road}; const intake=reportIntake(words,null,answers);
 expect(intake.pair).toEqual([expect.stringMatching(/^(sewer|water_leak)$/),'road_damage']);
 const result=prepareReportIntake(words,{coverage:'inside',problem_type:intake.type ?? 'something_else',...intake.facts},confirmed(answers),true,true);
 expect(['linked','inspect']).toContain(result.decision?.kind);
 if (road==='pwd') expect(result.decision?.kind).toBe('linked');
});
for (const words of covers) for (const outlet of outlets) it(`covers: ${words} [${outlet}]`, () => {
 const answers={outlet,road:'pwd'}; const intake=reportIntake(words,null,answers);
 expect(intake.pair).toEqual(['sewer','storm_drain']);
 const result=decideReportIntake(intake,confirmed(answers));
 expect(result.kind).toBe(outlet==='side'||outlet==='middle'?'inspect':'linked');
});
