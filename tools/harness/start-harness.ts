import { readBuildOrder } from './build-order';
import { startCheckProgram } from './check-program';
import { listClaudeSessions } from './claude-sessions';
import { holdNextTicket } from './harness';
import { describeTicket, STREAM_NUMBERS, type Harness, type HeldTicket } from './harness.domain';
import { HarnessError } from './harness.error';
import { linkReconnectSkill } from './personal-skill';
import { listHeldTickets, withProgressStore } from './progress-store';
import { describeFailure } from './stream-check';
import { prepareClone } from './stream-clones';
import type { ClaudeSession } from './stream-session.domain';
import {
  chooseStreamStep,
  listStartedSessions,
  startStreamSession,
  takeStreamStep,
} from './stream-sessions';

interface StreamStart {
  stream: number;
  held: HeldTicket | undefined;
  sessions: ClaudeSession[];
}

export async function startHarness(harness: Harness): Promise<string> {
  const stopReason = await holdTicketsForFreeStreams(harness);
  const sessions = await listClaudeSessions(harness);
  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const starts = STREAM_NUMBERS.map(stream => {
    const held = heldTickets.find(ticket => ticket.stream === stream);
    return startStream(harness, { stream, held, sessions });
  });
  const streamLines = await Promise.all(starts);
  const skillLines = await linkReconnectSkill(harness);
  await startCheckProgram(harness);

  const hasFreeStream = heldTickets.length < STREAM_NUMBERS.length;
  const reasonLines = hasFreeStream ? [`Nothing more picked. ${stopReason}`] : [];
  return [...streamLines, ...reasonLines, ...skillLines].join('\n');
}

async function holdTicketsForFreeStreams(harness: Harness): Promise<string> {
  try {
    const buildOrder = await readBuildOrder(harness.gh);
    return withProgressStore(harness.databasePath, database => {
      let pick = holdNextTicket(database, buildOrder);

      while (pick.kind === 'picked') {
        pick = holdNextTicket(database, buildOrder);
      }

      return pick.reason;
    });
  } catch (error) {
    if (!(error instanceof HarnessError)) {
      throw error;
    }

    return error.message;
  }
}

async function startStream(harness: Harness, start: StreamStart): Promise<string> {
  const { stream, held, sessions } = start;

  try {
    await prepareClone(harness, stream);

    if (held === undefined) {
      return `Stream ${stream}: free`;
    }

    const result = await startHeldTicket(harness, held, sessions);
    const ticket = describeTicket(held.ticketNumber, held.ticketTitle);
    return `Stream ${stream}: ${result} ${ticket}`;
  } catch (error) {
    return describeFailure(stream, error);
  }
}

async function startHeldTicket(
  harness: Harness,
  held: HeldTicket,
  sessions: ClaudeSession[]
): Promise<string> {
  const startedSessions = listStartedSessions(harness);
  const saved = startedSessions.find(({ stream }) => stream === held.stream);

  if (saved === undefined) {
    await startStreamSession(harness, held);
    return 'started';
  }

  const session = sessions.find(({ sessionId }) => sessionId === saved.sessionId);
  const step = await chooseStreamStep(harness, saved, session);
  await takeStreamStep(harness, { saved, session, step });
  return step === 'leave' ? 'already running' : 'resumed';
}
