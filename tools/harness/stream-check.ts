import { listClaudeSessions } from './claude-sessions';
import type { Harness } from './harness.domain';
import { HarnessError } from './harness.error';
import { withProgressStore } from './progress-store';
import { listStreamSessions, saveReconnectWaiting, saveWasWorking } from './session-store';
import type { ClaudeSession, SessionStep } from './stream-session.domain';
import {
  chooseStreamStep,
  listStartedSessions,
  stopTaggedPrograms,
  takeStreamStep,
  type StartedSession,
} from './stream-sessions';

const STEP_RESULTS: Record<SessionStep, string> = {
  leave: 'left alone',
  wake: 'woken, because its session was not running',
  restart: 'restarted, to connect it to the phone',
};

export async function checkStreams(harness: Harness): Promise<string[]> {
  const sessions = await listClaudeSessions(harness);
  const startedSessions = listStartedSessions(harness);
  const lines: string[] = [];

  for (const saved of startedSessions) {
    const session = sessions.find(({ sessionId }) => sessionId === saved.sessionId);
    const streamLines = await checkStream(harness, saved, session);
    lines.push(...streamLines);
  }

  const stoppedCount = await stopLeftoverPrograms(harness);
  const leftoverLines = stoppedCount === 0 ? [] : [`Leftover programs stopped: ${stoppedCount}`];
  return [...lines, ...leftoverLines];
}

export function saveRunningWork(
  harness: Harness,
  stream: number,
  session: ClaudeSession | undefined
): void {
  if (session?.pid === undefined) {
    return;
  }

  const wasWorking = session.isWorking;
  withProgressStore(harness.databasePath, database =>
    saveWasWorking(database, { stream, wasWorking })
  );
}

export function describeFailure(stream: number, error: unknown): string {
  if (!(error instanceof HarnessError)) {
    throw error;
  }

  return `Stream ${stream}: ${error.message}`;
}

async function checkStream(
  harness: Harness,
  saved: StartedSession,
  session: ClaudeSession | undefined
): Promise<string[]> {
  const { stream } = saved;
  saveRunningWork(harness, stream, session);

  try {
    const step = await chooseStreamStep(harness, saved, session);
    await takeStreamStep(harness, { saved, session, step });

    if (step === 'leave') {
      return [];
    }

    withProgressStore(harness.databasePath, database =>
      saveReconnectWaiting(database, { stream, isReconnectWaiting: false })
    );
    return [`Stream ${stream}: ${STEP_RESULTS[step]}`];
  } catch (error) {
    return [describeFailure(stream, error)];
  }
}

async function stopLeftoverPrograms(harness: Harness): Promise<number> {
  const sessions = withProgressStore(harness.databasePath, listStreamSessions);
  const currentTags = new Set(sessions.map(session => session.tag));
  return stopTaggedPrograms(harness, tag => !currentTags.has(tag));
}
