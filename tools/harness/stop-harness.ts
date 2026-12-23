import { stopCheckProgram } from './check-program';
import { listClaudeSessions } from './claude-sessions';
import type { Harness } from './harness.domain';
import { saveRunningWork } from './stream-check';
import { listStartedSessions, stopStreamSessions, stopTaggedPrograms } from './stream-sessions';

export async function stopHarness(harness: Harness): Promise<string> {
  await stopCheckProgram(harness);
  const sessions = await listClaudeSessions(harness);
  const startedSessions = listStartedSessions(harness);

  for (const { stream, sessionId } of startedSessions) {
    const session = sessions.find(listed => listed.sessionId === sessionId);
    saveRunningWork(harness, stream, session);
  }

  await stopStreamSessions(harness, startedSessions);
  await stopTaggedPrograms(harness, () => true);
  return 'Every stream has stopped. The next start continues each one where it left off.';
}
