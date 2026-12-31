import { listOpenBuilds } from './build-store';
import { isConnectedToPhone } from './claude-sessions';
import { listPageProblems } from './hand-tests/page-program';
import { findFinishedTicket } from './finished-tickets';
import { describeStreamCount, describeTicket, type Harness } from './harness.domain';
import { readPlaces } from './place-store';
import { listHeldTickets, withProgressStore } from './progress-store';
import { COMPUTER_NAMES } from './stream-place.domain';
import type { ClaudeSession } from './stream-session.domain';
import { readStreams } from './stream-sessions';
import { listTicketsAhead } from './ticket-builds.domain';

export async function listStreams(harness: Harness): Promise<string> {
  const places = readPlaces(harness);
  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const streams = await readStreams(harness);
  const placeLines = places.map(async ({ stream, computer }) => {
    const label = `Stream ${stream} on the ${COMPUTER_NAMES[computer]}`;
    const held = heldTickets.find(ticket => ticket.stream === stream);

    if (held === undefined) {
      return `${label}: free`;
    }

    const own = streams.find(({ saved }) => saved.stream === stream);
    const state = await describeSession(harness, held.ticketNumber, own?.session);
    const ticket = describeTicket(held.ticketNumber, held.ticketTitle);
    return [`${label}: ${ticket}.`, ...describeFinish(harness, held.ticketNumber), state].join(' ');
  });
  const lines = await Promise.all(placeLines);
  const pageProblems = await listPageProblems(harness);
  return [...lines, ...listTicketsWithoutPlace(harness), ...pageProblems].join('\n');
}

export function listTicketsWithoutPlace(harness: Harness): string[] {
  const places = readPlaces(harness);
  const running = new Set(places.map(place => place.stream));
  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const waiting = heldTickets.filter(held => !running.has(held.stream));
  const count = describeStreamCount(places.length);
  return waiting.map(({ stream, ticketNumber, ticketTitle }) => {
    const line =
      `Stream ${stream} does not run, because the harness has ${count} now. ` +
      `It keeps ${describeTicket(ticketNumber, ticketTitle)}`;
    return [line, ...describeFinish(harness, ticketNumber)].join('. ');
  });
}

function describeFinish(harness: Harness, ticketNumber: number): string[] {
  const finished = findFinishedTicket(harness, ticketNumber);

  if (finished === undefined) {
    return [];
  }

  return finished.isSessionDone
    ? ['Its session is marked done, and the next check ends it.']
    : ['Its ticket is finished, but its session is not done yet.'];
}

async function describeSession(
  harness: Harness,
  ticketNumber: number,
  session: ClaudeSession | undefined
): Promise<string> {
  if (session?.pid === undefined) {
    return 'Its session does not run.';
  }

  const isConnected = await isConnectedToPhone(harness, session.pid);
  const work = session.isWorking ? 'It is working' : describeWait(harness, ticketNumber);
  return `${work}, and the phone is ${isConnected ? 'connected' : 'not connected'}.`;
}

function describeWait({ databasePath }: Harness, ticketNumber: number): string {
  const builds = withProgressStore(databasePath, listOpenBuilds);
  const isWaiting = builds.some(
    build => build.ticketNumber === ticketNumber && build.state === 'waiting'
  );
  const ahead = listTicketsAhead(ticketNumber, builds).map(number => `#${number}`);
  return isWaiting && ahead.length > 0
    ? `Its plan is ready, and it waits for ${ahead.join(', ')} in the same area`
    : 'It waits for you';
}
