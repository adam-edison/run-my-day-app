import { readFileSync } from 'node:fs';
import {
  casesToTest,
  latestResult,
  listTickets,
  readHandTest,
  readMergeQueue,
  resultNotes,
  ticketOf,
  writeJson,
  type Places,
} from './hand-tests.mts';
import { updateDevEnvironment } from './dev-environment.mts';
import { cleanUpMerges } from './merge-cleanup.mts';
import { startReadyCopies } from './ready-copies.mts';
import type { Routine, RoutinePullRequest } from './routine.mts';

export async function runRoutineSteps(routine: Routine): Promise<void> {
  const open = await readPullRequests(routine, 'open');
  queuePassedTests(routine, open);
  await updateDevEnvironment(routine);
  await cleanUpMerges(routine, open, await readPullRequests(routine, 'merged'));
  await startReadyCopies(routine, open);
}

export function passedTickets(places: Places): { ticket: string; notes: string[] }[] {
  return listTickets(places).flatMap(ticket => {
    const result = latestResult(places, ticket);
    if (!result || casesToTest(places, ticket) > 0) return [];
    return [{ ticket, notes: resultNotes(readFileSync(result, 'utf8')) }];
  });
}

export function ticketPullRequests<T extends RoutinePullRequest>(ticket: string, open: T[]): T[] {
  return open
    .filter(pullRequest => !pullRequest.isDraft && ticketOf(pullRequest.headRefName) === ticket)
    .sort((first, second) => first.number - second.number);
}

function queuePassedTests(routine: Routine, open: RoutinePullRequest[]): void {
  const { places, tools } = routine;
  const queue = readMergeQueue(places);
  const queued = new Set(queue.map(entry => entry.number));
  const added = passedTickets(places)
    .filter(({ notes }) => notes.length === 0)
    .flatMap(({ ticket }) => {
      const caseCount = readHandTest(places, ticket).cases.length;
      const reason = `#${ticket} passed all ${caseCount} hand test cases.`;
      return ticketPullRequests(ticket, open)
        .filter(pullRequest => !queued.has(pullRequest.number))
        .map(pullRequest => ({ number: pullRequest.number, reason }));
    });
  if (added.length === 0) return;
  writeJson(places.mergeQueueFile, [...queue, ...added]);
  for (const entry of added) tools.log(`AUTO MERGE-QUEUE ${entry.number}`);
}

async function readPullRequests(routine: Routine, state: string): Promise<RoutinePullRequest[]> {
  const fields = 'number,title,url,headRefName,headRefOid,isDraft';
  const listArguments = ['pr', 'list', '--state', state, '--limit', '100', '--json', fields];
  const output = await routine.tools.run('gh', listArguments, routine.places.mainCheckout);
  return JSON.parse(output) as RoutinePullRequest[];
}
