import { stopSession } from './claude-sessions';
import type { Harness } from './harness.domain';
import { describeHarnessError, HarnessError } from './harness.error';
import { findTaggedPrograms } from './running-program.domain';
import { listRunningPrograms, stopPrograms, waitForExit } from './running-programs';
import type { StreamWithSession } from './stream-session.domain';

const SESSION_EXIT_LIMIT_MILLISECONDS = 10_000;

export async function stopStreams(harness: Harness, streams: StreamWithSession[]): Promise<void> {
  const stops = streams.map(stream => stopStreamSession(harness, stream));
  const failures = await Promise.all(stops);
  const tags = new Set(streams.map(({ saved }) => saved.tag));
  await stopTaggedPrograms(harness, tag => tags.has(tag));
  const failureLines = failures.flat();

  if (failureLines.length > 0) {
    throw new HarnessError(failureLines.join('\n'));
  }
}

export async function stopTaggedPrograms(
  harness: Harness,
  isWantedTag: (tag: string) => boolean
): Promise<number> {
  const programs = await listRunningPrograms(harness);
  const pids = findTaggedPrograms(programs, {
    harnessFolder: harness.repositoryFolder,
    ownPid: process.pid,
    isWantedTag,
  });
  await stopPrograms(pids);
  return pids.length;
}

async function stopStreamSession(
  harness: Harness,
  { saved, session }: StreamWithSession
): Promise<string[]> {
  if (session?.pid === undefined) {
    return [];
  }

  const command = `claude stop ${session.id}`;

  try {
    await stopSession(harness, session);
  } catch (error) {
    const reason = describeHarnessError(error);
    return [`Stream ${saved.stream} did not stop. ${reason}. Try: ${command}`];
  }

  const remaining = await waitForExit([session.pid], SESSION_EXIT_LIMIT_MILLISECONDS);
  return remaining.length === 0
    ? []
    : [`Stream ${saved.stream} still runs 10 seconds after its stop. Try: ${command}`];
}
