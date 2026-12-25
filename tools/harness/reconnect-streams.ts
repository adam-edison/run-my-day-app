import { isBackgroundProgramRunning } from './background-programs';
import type { Harness } from './harness.domain';
import { describeHarnessError, HarnessError } from './harness.error';
import { withProgressStore } from './progress-store';
import { saveReconnectWaiting } from './session-store';
import type { StreamWithSession } from './stream-session.domain';
import { chooseStreamStep, readPlacedStreams, takeStreamStep } from './stream-sessions';

export async function reconnectStreams(harness: Harness): Promise<string> {
  const isRunning = await isBackgroundProgramRunning(harness, harness.check);

  if (!isRunning) {
    throw new HarnessError('The harness is not running. Start it first.');
  }

  const streams = await readPlacedStreams(harness);
  const reconnects = streams.map(stream => reconnectStream(harness, stream));
  const lines = await Promise.all(reconnects);
  return lines.length === 0 ? 'No stream has a session to reconnect.' : lines.join('\n');
}

async function reconnectStream(harness: Harness, stream: StreamWithSession): Promise<string> {
  const { saved, session } = stream;
  const label = `Stream ${saved.stream}`;
  const waiting = { stream: saved.stream, isReconnectWaiting: true };
  withProgressStore(harness.databasePath, database => saveReconnectWaiting(database, waiting));

  try {
    const waitingStream = { saved: { ...saved, isReconnectWaiting: true }, session };
    const step = await chooseStreamStep(harness, waitingStream);
    await takeStreamStep(harness, stream, step);
    return `${label}: ${step === 'leave' ? 'busy, reconnects when it finishes' : 'reconnected'}`;
  } catch (error) {
    const reason = describeHarnessError(error);
    return `${label}: ${reason}`;
  }
}
