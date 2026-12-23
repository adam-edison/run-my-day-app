import type { Harness } from './harness.domain';
import { describeHarnessError } from './harness.error';
import { withProgressStore } from './progress-store';
import { listStreamSessions } from './session-store';
import { stopTaggedPrograms } from './stop-streams';
import type { SessionStep, StreamWithSession } from './stream-session.domain';
import { chooseStreamStep, readStreams, saveRunningWork, takeStreamStep } from './stream-sessions';

const STEP_RESULTS: Record<SessionStep, string> = {
  leave: 'left alone',
  wake: 'woken, because its session was not running',
  restart: 'restarted, to connect it to the phone',
};

export async function checkStreams(harness: Harness): Promise<string[]> {
  const streams = await readStreams(harness);
  const lines: string[] = [];

  for (const stream of streams) {
    const streamLines = await checkStream(harness, stream);
    lines.push(...streamLines);
  }

  const stoppedCount = await stopLeftoverPrograms(harness);
  const leftoverLines = stoppedCount === 0 ? [] : [`Leftover programs stopped: ${stoppedCount}`];
  return [...lines, ...leftoverLines];
}

async function checkStream(harness: Harness, stream: StreamWithSession): Promise<string[]> {
  const label = `Stream ${stream.saved.stream}`;
  saveRunningWork(harness, stream);

  try {
    const step = await chooseStreamStep(harness, stream);
    await takeStreamStep(harness, stream, step);
    return step === 'leave' ? [] : [`${label}: ${STEP_RESULTS[step]}`];
  } catch (error) {
    const reason = describeHarnessError(error);
    return [`${label}: ${reason}`];
  }
}

async function stopLeftoverPrograms(harness: Harness): Promise<number> {
  const sessions = withProgressStore(harness.databasePath, listStreamSessions);
  const currentTags = new Set(sessions.map(session => session.tag));
  return stopTaggedPrograms(harness, tag => !currentTags.has(tag));
}
