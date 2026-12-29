import { listPullReadiness } from '../../github/merge-readiness';
import type { Harness } from '../harness.domain';
import { inTransaction, withProgressStore } from '../progress-store';
import { readStreams } from '../stream-sessions';
import type { OpenPullRequest } from './hand-test.domain';
import { findHandTest, tellStream } from './hand-test-changes';
import { writeConflictMessage, writeFailedCheckMessage } from './hand-test-message.domain';
import {
  listOpenPullRequests,
  markReadinessTold,
  savePullReadiness,
  type SavedPullRequest,
} from './open-pull-requests';
import { findStream } from './results-progress';

export async function updateMergeReadiness(harness: Harness): Promise<void> {
  if (listSavedPulls(harness).length === 0) {
    return;
  }

  const newest = await listPullReadiness(harness.github);
  withProgressStore(harness.databasePath, database =>
    inTransaction(database, () => newest.forEach(pull => savePullReadiness(database, pull)))
  );
  const untold = listSavedPulls(harness).filter(saved => isStreamNeeded(harness, saved));

  if (untold.length > 0) {
    await tellIdleStreams(
      harness,
      untold.map(({ pull }) => pull)
    );
  }
}

function listSavedPulls({ databasePath }: Harness): SavedPullRequest[] {
  return withProgressStore(databasePath, listOpenPullRequests);
}

function isStreamNeeded(harness: Harness, { pull, isReadinessTold }: SavedPullRequest): boolean {
  if (isReadinessTold) {
    return false;
  }

  const isConflictHandled = findHandTest(harness, pull.ticketNumber) !== undefined;
  return pull.readiness === 'failed' || (pull.readiness === 'conflict' && !isConflictHandled);
}

async function tellIdleStreams(harness: Harness, pulls: OpenPullRequest[]): Promise<void> {
  const streams = await readStreams(harness);
  const sessions = streams.flatMap(({ session }) => session ?? []);

  for (const { ticketNumber, number, readiness } of pulls) {
    const { session, hasMessages } = findStream(harness, ticketNumber, sessions);
    const isIdle = session?.pid !== undefined && !session.isWorking && !session.hasBackgroundWork;

    if (isIdle && !hasMessages) {
      const message =
        readiness === 'conflict'
          ? writeConflictMessage(ticketNumber)
          : writeFailedCheckMessage(ticketNumber, number);
      tellStream(harness, ticketNumber, message);
      withProgressStore(harness.databasePath, database => markReadinessTold(database, number));
    }
  }
}
