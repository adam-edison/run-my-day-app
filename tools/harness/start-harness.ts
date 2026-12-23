import { readBuildOrder } from './build-order';
import { startCheckProgram } from './check-program';
import { holdNextTicket } from './harness';
import { describeTicket, STREAM_NUMBERS, type Harness, type HeldTicket } from './harness.domain';
import { describeHarnessError } from './harness.error';
import { linkReconnectSkill } from './personal-skill';
import { listHeldTickets, withProgressStore } from './progress-store';
import { prepareClone } from './stream-clones';
import {
  chooseStreamStep,
  readStreams,
  startStreamSession,
  takeStreamStep,
} from './stream-sessions';

export async function startHarness(harness: Harness): Promise<string> {
  const stopReason = await holdTicketsForFreeStreams(harness);
  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const starts = STREAM_NUMBERS.map(stream => {
    const held = heldTickets.find(ticket => ticket.stream === stream);
    return startStream(harness, stream, held);
  });
  const streamLines = await Promise.all(starts);
  const skillLines = await linkReconnectSkill(harness);
  await startCheckProgram(harness);

  const hasFreeStream = heldTickets.length < STREAM_NUMBERS.length;
  const reasonLines = hasFreeStream ? [`Nothing more picked. ${stopReason}`] : [];
  return [...streamLines, ...reasonLines, ...skillLines].join('\n');
}

export async function startFreeStreams(harness: Harness): Promise<string[]> {
  const heldBefore = withProgressStore(harness.databasePath, listHeldTickets);

  if (heldBefore.length === STREAM_NUMBERS.length) {
    return [];
  }

  await holdTicketsForFreeStreams(harness);
  const heldAfter = withProgressStore(harness.databasePath, listHeldTickets);
  const heldStreams = new Set(heldBefore.map(held => held.stream));
  const newlyHeld = heldAfter.filter(held => !heldStreams.has(held.stream));
  const starts = newlyHeld.map(held => startStream(harness, held.stream, held));
  return Promise.all(starts);
}

async function holdTicketsForFreeStreams(harness: Harness): Promise<string> {
  try {
    const buildOrder = await readBuildOrder(harness);
    return withProgressStore(harness.databasePath, database => {
      let pick = holdNextTicket(database, buildOrder);

      while (pick.kind === 'picked') {
        pick = holdNextTicket(database, buildOrder);
      }

      return pick.reason;
    });
  } catch (error) {
    return describeHarnessError(error);
  }
}

async function startStream(
  harness: Harness,
  stream: number,
  held: HeldTicket | undefined
): Promise<string> {
  const ticket = held === undefined ? 'free' : describeTicket(held.ticketNumber, held.ticketTitle);

  try {
    await prepareClone(harness, stream);
    const result = held === undefined ? '' : await startHeldTicket(harness, held);
    return `Stream ${stream}: ${result}${ticket}`;
  } catch (error) {
    const reason = describeHarnessError(error);
    return `Stream ${stream}: ${ticket}, but it did not start. ${reason}`;
  }
}

async function startHeldTicket(harness: Harness, held: HeldTicket): Promise<string> {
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
