import { existsSync } from 'node:fs';
import type { DatabaseSync } from 'node:sqlite';

import type { ProjectTicket } from '../github/github.domain';
import { readBuildOrder, setTicketsInProgress } from './build-order';
import { startBackgroundProgram, stopBackgroundProgram } from './background-programs';
import { removeLeftoverContainers } from './containers';
import { findFinishedTicket } from './finished-tickets';
import { startPage } from './hand-tests/page-program';
import { holdNextTicket } from './harness';
import { describeTicket, type Harness, type HeldTicket, type StartLimit } from './harness.domain';
import { describeHarnessError } from './harness.error';
import { checkMacMini } from './mac-mini-check';
import { linkHarnessSkills } from './personal-skills';
import { listSavedPlaces, readPlaces, savePlaces } from './place-store';
import { countTicketsHeldSince, listHeldTickets, withProgressStore } from './progress-store';
import { listStreamSessions } from './session-store';
import { removeUnusedParts } from './shared-parts';
import { stopStreams } from './stop-streams';
import { findWorkFolder, prepareClone, toCloneFolder } from './stream-clones';
import {
  COMPUTER_NAMES,
  listComputers,
  parseStreamNumbers,
  type Computer,
  type StreamPlace,
} from './stream-place.domain';
import {
  chooseStreamStep,
  readStreams,
  saveRunningWork,
  startStreamSession,
  takeStreamStep,
} from './stream-sessions';
import { listTicketsWithoutPlace } from './stream-status';
import { listUsedComputers } from './used-computers';

const MILLISECONDS_PER_MINUTE = 60_000;

interface HandedOutTickets {
  stopReason: string;
  statusLines: string[];
}

export async function startHarness(harness: Harness, numbersText?: string): Promise<string> {
  const { streams: defaultNumbers } = harness.settings;
  const numbers = numbersText === undefined ? defaultNumbers : parseStreamNumbers(numbersText);
  const warningLines = numbers.macMini > 0 ? await checkMacMini(harness) : [];
  const places = savePlaces(harness, numbers);
  await stopStreamsWithoutPlace(harness);

  const { stopReason, statusLines } = await holdTicketsForFreeStreams(harness);
  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const starts = places.map(place => {
    const held = heldTickets.find(ticket => ticket.stream === place.stream);
    return startStream(harness, place, held);
  });
  const streamLines = await Promise.all(starts);
  const waitingLines = listTicketsWithoutPlace(harness);
  const partsLines = await removePartsOfOldWork(harness);
  const skillLines = await linkHarnessSkills(harness);
  await startBackgroundProgram(harness, harness.check);
  const pageLines = await startPage(harness);

  const hasFreeStream = places.some(
    ({ stream }) => !heldTickets.some(held => held.stream === stream)
  );
  const reasonLines = hasFreeStream ? [`Nothing more picked. ${stopReason}`] : [];
  const extraLines = [
    ...reasonLines,
    ...statusLines,
    ...warningLines,
    ...partsLines,
    ...skillLines,
    ...pageLines,
  ];
  return [...streamLines, ...waitingLines, ...extraLines].join('\n');
}

export async function startFreeStreams(harness: Harness): Promise<string[]> {
  const heldBefore = withProgressStore(harness.databasePath, listHeldTickets);
  const places = readPlaces(harness);
  const freePlaces = places.filter(
    ({ stream }) => !heldBefore.some(held => held.stream === stream)
  );

  if (freePlaces.length === 0) {
    return [];
  }

  const { statusLines } = await holdTicketsForFreeStreams(harness);
  const heldAfter = withProgressStore(harness.databasePath, listHeldTickets);
  const starts = freePlaces.flatMap(place => {
    const held = heldAfter.find(ticket => ticket.stream === place.stream);
    return held === undefined ? [] : [startStream(harness, place, held)];
  });
  const startLines = await Promise.all(starts);
  return [...statusLines, ...startLines];
}

async function stopStreamsWithoutPlace(harness: Harness): Promise<void> {
  const placed = new Set(readPlaces(harness).map(place => place.stream));
  const sessions = withProgressStore(harness.databasePath, listStreamSessions);

  if (sessions.every(({ stream }) => placed.has(stream))) {
    return;
  }

  await stopBackgroundProgram(harness, harness.check);
  const streams = await readStreams(harness);
  const withoutPlace = streams.filter(({ saved }) => !placed.has(saved.stream));
  withoutPlace.forEach(stream => saveRunningWork(harness, stream));
  await stopStreams(harness, withoutPlace);
}

async function removePartsOfOldWork(harness: Harness): Promise<string[]> {
  const placed = listComputers(readPlaces(harness));
  const computers = [...new Set([...placed, ...listUsedComputers(harness)])];
  const removals = computers.map(computer => removeOldWork(harness, computer));
  const lines = await Promise.all(removals);
  return lines.flat();
}

async function removeOldWork(harness: Harness, computer: Computer): Promise<string[]> {
  try {
    await removeLeftoverContainers(harness, computer);
    const folders = await listWorkFolders(harness);
    await removeUnusedParts(harness, computer, folders);
    return [];
  } catch (error) {
    const reason = describeHarnessError(error);
    return [`The ${COMPUTER_NAMES[computer]} still holds containers of old work. ${reason}`];
  }
}

async function listWorkFolders(harness: Harness): Promise<string[]> {
  const cloneFolders = listSavedPlaces(harness).map(({ stream }) => toCloneFolder(harness, stream));
  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const cloned = heldTickets.filter(({ stream }) => existsSync(toCloneFolder(harness, stream)));
  const workFolders = await Promise.all(cloned.map(held => findWorkFolder(harness, held)));
  return [harness.repositoryFolder, ...cloneFolders, ...workFolders];
}

async function holdTicketsForFreeStreams(harness: Harness): Promise<HandedOutTickets> {
  try {
    const buildOrder = await readBuildOrder(harness);
    const streams = readPlaces(harness).map(place => place.stream);
    const tickets: ProjectTicket[] = [];
    const stopReason = withProgressStore(harness.databasePath, database => {
      while (countNewTickets(harness, database) < harness.startLimit.tickets) {
        const pick = holdNextTicket(database, buildOrder, streams);

        if (pick.kind === 'none') {
          return pick.reason;
        }

        tickets.push(pick.ticket);
      }

      return describeStartLimit(harness.startLimit);
    });
    const statusLines = await setTicketsInProgress(harness, tickets);
    return { stopReason, statusLines };
  } catch (error) {
    return { stopReason: describeHarnessError(error), statusLines: [] };
  }
}

function countNewTickets({ startLimit }: Harness, database: DatabaseSync): number {
  const since = new Date(Date.now() - startLimit.minutes * MILLISECONDS_PER_MINUTE);
  return countTicketsHeldSince(database, since.toISOString());
}

function describeStartLimit({ tickets, minutes }: StartLimit): string {
  const rule = `At most ${tickets} tickets start in ${minutes} minutes`;
  return `${rule}, so that their questions do not all come at once. The next one starts later.`;
}

async function startStream(
  harness: Harness,
  { stream, computer }: StreamPlace,
  held: HeldTicket | undefined
): Promise<string> {
  const label = `Stream ${stream} on the ${COMPUTER_NAMES[computer]}`;
  const ticket = held === undefined ? 'free' : describeTicket(held.ticketNumber, held.ticketTitle);

  try {
    await prepareClone(harness, stream);
    const result = held === undefined ? '' : await startHeldTicket(harness, held);
    return `${label}: ${result}${ticket}`;
  } catch (error) {
    const reason = describeHarnessError(error);
    return `${label}: ${ticket}, but it did not start. ${reason}`;
  }
}

async function startHeldTicket(harness: Harness, held: HeldTicket): Promise<string> {
  if (findFinishedTicket(harness, held.ticketNumber)?.isSessionDone === true) {
    return 'done with ';
  }

  const streams = await readStreams(harness);
  const stream = streams.find(({ saved }) => saved.stream === held.stream);

  if (stream === undefined) {
    await startStreamSession(harness, held);
    return 'started ';
  }

  const step = await chooseStreamStep(harness, stream);
  await takeStreamStep(harness, stream, step);
  return step === 'leave' ? 'already running ' : 'resumed ';
}
