import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { writeJson } from './hand-tests.mts';
import {
  callsOf,
  linesOf,
  makePlaces,
  makeRoutine,
  readyAnswers,
  writeReadyTicket,
} from './routine-fakes';
import { runRoutineSteps } from './routine-steps.mts';

describe('starting copies for ready pull requests', () => {
  it('builds the branch and starts its copy on the next free port', async () => {
    const places = makePlaces();
    writeReadyTicket(places);
    const routine = makeRoutine(places, { answers: readyAnswers(false) });

    await runRoutineSteps(routine);

    expect(callsOf(routine).filter(call => call.includes('/w/600'))).toEqual([
      'npm install in /w/600',
      'npm run build:web in /w/600',
      `start copy /w/600 3400 ${places.copyLogsFolder}/copy-600.log`,
    ]);
    expect(JSON.parse(readFileSync(places.copiesFile, 'utf8'))).toEqual({
      '384': 'http://localhost:3200',
      '600': 'http://localhost:3400',
    });
    expect(linesOf(routine)).toEqual(['AUTO COPY 600 http://localhost:3400']);
  });

  it('does not start a copy for a draft pull request', async () => {
    const places = makePlaces();
    writeReadyTicket(places);
    const routine = makeRoutine(places, { answers: readyAnswers(true) });

    await runRoutineSteps(routine);

    expect(callsOf(routine).filter(call => call.includes('/w/600'))).toEqual([]);
  });

  it('does not start a second copy for a ticket already on the page', async () => {
    const places = makePlaces();
    writeReadyTicket(places);
    writeJson(places.copiesFile, { '600': 'http://localhost:3200' });
    const routine = makeRoutine(places, { answers: readyAnswers(false) });

    await runRoutineSteps(routine);

    expect(callsOf(routine).filter(call => call.includes('/w/600'))).toEqual([]);
  });

  it('reports a copy that did not start once, and does not retry the same commit', async () => {
    const places = makePlaces();
    writeReadyTicket(places);
    const routine = makeRoutine(places, { answers: readyAnswers(false), copyStarts: false });

    await runRoutineSteps(routine);
    await runRoutineSteps(routine);

    expect(callsOf(routine).filter(call => call.startsWith('start copy'))).toHaveLength(1);
    expect(linesOf(routine)).toEqual([
      `AUTO COPY FAILED 600: see ${places.copyLogsFolder}/copy-600.log`,
    ]);
    expect(JSON.parse(readFileSync(places.copiesFile, 'utf8'))).toEqual({
      '384': 'http://localhost:3200',
    });
  });
});
