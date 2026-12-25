import { stopBackgroundProgram } from './background-programs';
import { stopContainers } from './containers';
import { endPageSharing } from './hand-tests/page-program';
import type { Harness } from './harness.domain';
import { describeHarnessError, HarnessError } from './harness.error';
import { stopStreams, stopTaggedPrograms } from './stop-streams';
import { COMPUTER_NAMES, type Computer } from './stream-place.domain';
import { STREAM_TAG_VARIABLE } from './stream-session.domain';
import { readStreams, saveRunningWork } from './stream-sessions';
import { listRunningComputers } from './used-computers';

export async function stopHarness(harness: Harness): Promise<string> {
  await stopBackgroundProgram(harness, harness.check);
  const streams = await readStreams(harness);
  streams.forEach(stream => saveRunningWork(harness, stream));

  const ownTag = process.env[STREAM_TAG_VARIABLE];
  const ownStreams = streams.filter(({ saved }) => saved.tag === ownTag);
  const otherStreams = streams.filter(({ saved }) => saved.tag !== ownTag);

  const problems = [
    ...(await collectProblems(() => stopBackgroundProgram(harness, harness.page))),
    ...(await collectProblems(() => stopStreams(harness, otherStreams))),
    ...(await collectProblems(() => stopTaggedPrograms(harness, tag => tag !== ownTag))),
    ...(await stopContainersEverywhere(harness)),
    ...(await collectProblems(() => endPageSharing(harness))),
    ...(await collectProblems(() => stopStreams(harness, ownStreams))),
  ];

  if (problems.length > 0) {
    throw new HarnessError(problems.join('\n'));
  }

  return 'Every stream has stopped. The next start continues each one where it left off.';
}

async function collectProblems(stop: () => Promise<unknown>): Promise<string[]> {
  try {
    await stop();
    return [];
  } catch (error) {
    return [describeHarnessError(error)];
  }
}

async function stopContainersEverywhere(harness: Harness): Promise<string[]> {
  const computers = listRunningComputers(harness);
  const stops = computers.map(computer => stopContainersOn(harness, computer));
  const problems = await Promise.all(stops);
  return problems.flat();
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
