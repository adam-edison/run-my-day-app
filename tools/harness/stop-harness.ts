import { stopCheckProgram } from './check-program';
import type { Harness } from './harness.domain';
import { stopStreams, stopTaggedPrograms } from './stop-streams';
import { STREAM_TAG_VARIABLE } from './stream-session.domain';
import { readStreams, saveRunningWork } from './stream-sessions';

export async function stopHarness(harness: Harness): Promise<string> {
  await stopCheckProgram(harness);
  const streams = await readStreams(harness);
  streams.forEach(stream => saveRunningWork(harness, stream));

  const ownTag = process.env[STREAM_TAG_VARIABLE];
  const ownStreams = streams.filter(({ saved }) => saved.tag === ownTag);
  const otherStreams = streams.filter(({ saved }) => saved.tag !== ownTag);

  try {
    await stopStreams(harness, otherStreams);
  } finally {
    await stopTaggedPrograms(harness, tag => tag !== ownTag);
    await stopStreams(harness, ownStreams);
  }

  return 'Every stream has stopped. The next start continues each one where it left off.';
}
