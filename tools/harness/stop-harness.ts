import { stopCheckProgram } from './check-program';
import { stopContainers } from './containers';
import type { Harness } from './harness.domain';
import { describeHarnessError, HarnessError } from './harness.error';
import { listSavedPlaces } from './place-store';
import { stopStreams, stopTaggedPrograms } from './stop-streams';
import { COMPUTER_NAMES, listComputers, type Computer } from './stream-place.domain';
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
    await stopContainersEverywhere(harness);
    await stopStreams(harness, ownStreams);
  }

  return 'Every stream has stopped. The next start continues each one where it left off.';
}

async function stopContainersEverywhere(harness: Harness): Promise<void> {
  const computers = listComputers(listSavedPlaces(harness));
  const stops = computers.map(computer => stopContainersOn(harness, computer));
  const problems = (await Promise.all(stops)).flat();

  if (problems.length > 0) {
    throw new HarnessError(problems.join('\n'));
  }
}

async function stopContainersOn(harness: Harness, computer: Computer): Promise<string[]> {
  try {
    await stopContainers(harness, computer);
    return [];
  } catch (error) {
    const reason = describeHarnessError(error);
    return [`The tests and app copies on the ${COMPUTER_NAMES[computer]} did not stop. ${reason}`];
  }
}
