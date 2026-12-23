import { isCheckRunning } from './check-program';
import { listClaudeSessions } from './claude-sessions';
import type { Harness } from './harness.domain';
import { HarnessError } from './harness.error';
import { withProgressStore } from './progress-store';
import { saveReconnectWaiting } from './session-store';
import { describeFailure } from './stream-check';
import type { ClaudeSession } from './stream-session.domain';
import {
  chooseStreamStep,
  listStartedSessions,
  takeStreamStep,
  type StartedSession,
} from './stream-sessions';

export async function reconnectStreams(harness: Harness): Promise<string> {
  const isRunning = await isCheckRunning(harness);

  if (!isRunning) {
    throw new HarnessError('The harness is not running. Start it first.');
  }

  const sessions = await listClaudeSessions(harness);
  const startedSessions = listStartedSessions(harness);
  const reconnects = startedSessions.map(saved => {
    const session = sessions.find(({ sessionId }) => sessionId === saved.sessionId);
    return reconnectStream(harness, saved, session);
  });
  const lines = await Promise.all(reconnects);
  return lines.length === 0 ? 'No stream has a session to reconnect.' : lines.join('\n');
}

async function reconnectStream(
  harness: Harness,
  saved: StartedSession,
  session: ClaudeSession | undefined
): Promise<string> {
  const { stream } = saved;

  try {
    const step = await chooseStreamStep(harness, { ...saved, isReconnectWaiting: true }, session);
    await takeStreamStep(harness, { saved, session, step });
    const isReconnectWaiting = step === 'leave';
    withProgressStore(harness.databasePath, database =>
      saveReconnectWaiting(database, { stream, isReconnectWaiting })
    );
    const result = isReconnectWaiting ? 'busy, reconnects when it finishes' : 'reconnected';
    return `Stream ${stream}: ${result}`;
  } catch (error) {
    return describeFailure(stream, error);
  }
}
