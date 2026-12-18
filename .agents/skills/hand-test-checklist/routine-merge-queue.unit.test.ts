import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { writeJson } from './hand-tests.mts';
import {
  linesOf,
  makePlaces,
  makeRoutine,
  passAllCases,
  pullRequestList,
  writeHandTest,
} from './routine-fakes';
import { routineSections } from './routine-sections.mts';
import { runRoutineSteps } from './routine-steps.mts';

describe('queueing passed hand tests', () => {
  it("adds the ticket's ready pull requests to the merge queue when every case passed with no notes", async () => {
    const places = makePlaces();
    writeJson(places.copiesFile, { '384': 'http://localhost:4100' });
    writeHandTest(places, '384', ['Repeat a task', 'Stop repeating']);
    passAllCases(places, '384', '# Hand test results for #384\n\n1. passed\n2. passed\n');
    const open = pullRequestList([
      { number: 530, branch: '384-second-part' },
      { number: 529, branch: '384-repeat-a-task' },
      { number: 531, branch: '384-draft-part', isDraft: true },
      { number: 600, branch: '600-other-ticket' },
    ]);
    const routine = makeRoutine(places, { answers: { 'gh pr list --state open': open } });

    await runRoutineSteps(routine);

    expect(JSON.parse(readFileSync(places.mergeQueueFile, 'utf8'))).toEqual([
      { number: 529, reason: '#384 passed all 2 hand test cases.' },
      { number: 530, reason: '#384 passed all 2 hand test cases.' },
    ]);
    expect(linesOf(routine)).toEqual(['AUTO MERGE-QUEUE 529', 'AUTO MERGE-QUEUE 530']);
  });

  it('shows a passed hand test with notes under "Notes to handle" and leaves it out of the queue', async () => {
    const places = makePlaces();
    writeJson(places.copiesFile, { '488': 'http://localhost:3200' });
    writeHandTest(places, '488', ['Go to the next step']);
    const notes = '   Notes: The button is small.\n   Make it bigger.\n';
    const report = `# Hand test results for #488\n\n1. passed\n${notes}`;
    passAllCases(places, '488', report);
    const open = pullRequestList([{ number: 500, branch: '488-previous-and-next-step' }]);
    const routine = makeRoutine(places, { answers: { 'gh pr list --state open': open } });

    await runRoutineSteps(routine);

    expect(linesOf(routine)).toEqual([]);
    const section = (await routineSections(routine, JSON.parse(open))).notes;
    expect(section).toContain('<h1>Notes to handle</h1>');
    expect(section).toContain('#488</b> Ticket 488');
    expect(section).toContain('Case 1: The button is small.\nMake it bigger.');
  });

  it('leaves a ticket with an untested case out of the queue', async () => {
    const places = makePlaces();
    writeJson(places.copiesFile, { '384': 'http://localhost:4100' });
    writeHandTest(places, '384', ['Repeat a task']);
    passAllCases(places, '384', '# Hand test results for #384\n\n1. passed\n');
    writeHandTest(places, '384', ['Repeat a task', 'A new case']);
    const open = pullRequestList([{ number: 529, branch: '384-repeat-a-task' }]);
    const routine = makeRoutine(places, { answers: { 'gh pr list --state open': open } });

    await runRoutineSteps(routine);

    expect(linesOf(routine)).toEqual([]);
  });
});

describe('the "Not set up yet" heading', () => {
  it('lists each open pull request with no hand test and no merge entry', async () => {
    const places = makePlaces();
    writeJson(places.copiesFile, { '384': 'http://localhost:4100' });
    writeHandTest(places, '384', ['Repeat a task']);
    writeJson(places.mergeQueueFile, [{ number: 500, reason: 'Nothing to test on screen.' }]);
    const open = pullRequestList([
      { number: 529, branch: '384-repeat-a-task' },
      { number: 500, branch: '488-previous-and-next-step' },
      { number: 573, branch: '572-developer-setup-tasks' },
    ]);
    const routine = makeRoutine(places);

    const notSetUp = (await routineSections(routine, JSON.parse(open))).notSetUp;

    expect(notSetUp).toContain('<h1>Not set up yet</h1>');
    expect(notSetUp).toContain('<b>#573</b> Pull request 573');
    expect(notSetUp).not.toContain('#529');
    expect(notSetUp).not.toContain('#500');
  });
});
