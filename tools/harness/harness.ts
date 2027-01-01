import { compareMilestones } from '../github/build-order.domain';
import type { ProjectTicket } from '../github/github.domain';
import { moveToMilestone, readBuildOrder, setTicketsInProgress } from './build-order';
import { saveNewBuild } from './build-store';
import { removeLeftoverContainers } from './containers';
import { removeHandTest } from './hand-tests/hand-test-store';
import { removeTicketScreenshots } from './hand-tests/screenshot-files';
import {
  describeTicket,
  findCurrentMilestone,
  listAreaLabels,
  listStreamChoices,
  parseStreamNumber,
  pickNextTicket,
  type Harness,
  type HeldTicket,
  type TicketPick,
} from './harness.domain';
import { describeHarnessError, HarnessError, isExpectedError } from './harness.error';
import {
  freeStream,
  holdTicket,
  inTransaction,
  listHeldTickets,
  withProgressStore,
} from './progress-store';
import { readPlaces, renewAppCopy } from './place-store';
import { removeStreamSession } from './session-store';
import { stopStreams } from './stop-streams';
import type { StreamWithSession } from './stream-session.domain';
import { readStreams } from './stream-sessions';
import { listUsedComputers } from './used-computers';

const FAILED_EXIT_CODE = 1;

export async function pickTicketForFreeStream(harness: Harness): Promise<string> {
  const buildOrder = await readBuildOrder(harness);
  const streams = readPlaces(harness).map(place => place.stream);
  const pick = await holdNextTicket(harness, buildOrder, streams);

  if (pick.kind === 'none') {
    return `Nothing picked. ${pick.reason}`;
  }

  const { stream, ticket } = pick;
  const statusLines = await setTicketsInProgress(harness, [ticket]);
  const pickLine = `Stream ${stream} takes ${describeTicket(ticket.number, ticket.title)}`;
  return [pickLine, ...statusLines].join('\n');
}

export async function holdNextTicket(
  harness: Harness,
  buildOrder: ProjectTicket[],
  streams: number[]
): Promise<TicketPick<ProjectTicket>> {
  const milestone = findCurrentMilestone(buildOrder);
  const pick = withProgressStore(harness.databasePath, database =>
    inTransaction(database, () => {
      const heldTickets = listHeldTickets(database);
      const next = pickNextTicket(buildOrder, heldTickets, streams);

      if (next.kind === 'picked' && !isAfterMilestone(next.ticket, milestone)) {
        const { stream, ticket } = next;
        const ticketNumber = ticket.number;
        holdTicket(database, { stream, ticketNumber, ticketTitle: ticket.title });
        saveNewBuild(database, { ticketNumber, areas: listAreaLabels(ticket), state: 'planning' });
      }

      return next;
    })
  );

  if (pick.kind === 'none' || !isAfterMilestone(pick.ticket, milestone)) {
    return pick;
  }

  await moveToMilestone(harness, pick.ticket, milestone);
  const movedOrder = buildOrder.map(ticket =>
    ticket.number === pick.ticket.number ? { ...ticket, milestone, isMilestoneOpen: true } : ticket
  );
  return holdNextTicket(harness, movedOrder, streams);
}

export async function freeStreamByNumber(
  harness: Harness,
  streamText: string | undefined
): Promise<string> {
  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const listed = [...readPlaces(harness), ...heldTickets].map(({ stream }) => stream);
  const choices = [...new Set(listed)].sort((first, second) => first - second);
  const stream = parseStreamNumber(streamText, choices);

  if (stream === undefined) {
    throw new HarnessError(`Name a stream to free: ${listStreamChoices(choices)}.`);
  }

  const streams = await readStreams(harness);
  const ownStreams = streams.filter(({ saved }) => saved.stream === stream);
  const held = await freeHeldStream(harness, stream, ownStreams);
  const before = held === undefined ? 'It held no ticket.' : `It held #${held.ticketNumber}.`;
  const appCopyLines = await removeFreedAppCopy(harness);
  return [`Stream ${stream} is free. ${before}`, ...appCopyLines].join('\n');
}

export async function freeHeldStream(
  harness: Harness,
  stream: number,
  ownStreams: StreamWithSession[]
): Promise<HeldTicket | undefined> {
  const held = withProgressStore(harness.databasePath, database =>
    inTransaction(database, () => {
      removeStreamSession(database, stream);
      renewAppCopy(database, stream);
      const freed = freeStream(database, stream);

      if (freed !== undefined) {
        removeHandTest(database, freed.ticketNumber);
      }

      return freed;
    })
  );
  await stopStreams(harness, ownStreams);

  if (held !== undefined) {
    await removeTicketScreenshots(harness, held.ticketNumber);
  }

  return held;
}

export async function printResult(run: () => Promise<string> | string): Promise<void> {
  await exitWithResult(async () => {
    const message = await run();
    process.stdout.write(`${message}\n`);
    return 0;
  });
}

export async function exitWithResult(run: () => Promise<number>): Promise<void> {
  try {
    process.exitCode = await run();
  } catch (error) {
    if (!isExpectedError(error)) {
      throw error;
    }

    process.stderr.write(`${error.message}\n`);
    process.exitCode = FAILED_EXIT_CODE;
  }
}

function isAfterMilestone(ticket: ProjectTicket, milestone: string | null): boolean {
  return compareMilestones(ticket.milestone, milestone) > 0;
}

async function removeFreedAppCopy(harness: Harness): Promise<string[]> {
  const removals = listUsedComputers(harness).map(async computer => {
    try {
      await removeLeftoverContainers(harness, computer);
      return [];
    } catch (error) {
      const reason = describeHarnessError(error);
      return [`Its app copy was not removed. The next check removes it. ${reason}`];
    }
  });
  const lines = await Promise.all(removals);
  return lines.flat();
}
