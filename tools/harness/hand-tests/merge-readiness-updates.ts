import { listPullReadiness } from '../../github/merge-readiness';
import type { Harness } from '../harness.domain';
import { inTransaction, listHeldTickets, withProgressStore } from '../progress-store';
import { readStreams } from '../stream-sessions';
import { findHandTest, tellStream } from './hand-test-changes';
import { writeConflictMessage, writeFailedCheckMessage } from './hand-test-message.domain';
import {
  listOpenPullRequests,
  markReadinessTold,
  savePullReadiness,
  type SavedPullRequest,
} from './open-pull-requests';
import { listStreamMessages } from './stream-messages';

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
    await tellIdleStreams(harness, untold);
  }
}

function listSavedPulls({ databasePath }: Harness): SavedPullRequest[] {
  return withProgressStore(databasePath, listOpenPullRequests);
}

function isStreamNeeded(harness: Harness, saved: SavedPullRequest): boolean {
  const { ticketNumber, readiness, isReadinessTold } = saved;

  if (isReadinessTold) {
    return false;
  }

  const isConflictHandled = findHandTest(harness, ticketNumber) !== undefined;
  return readiness === 'failed' || (readiness === 'conflict' && !isConflictHandled);
}

async function tellIdleStreams(harness: Harness, pulls: SavedPullRequest[]): Promise<void> {
  const streams = await readStreams(harness);

  for (const { ticketNumber, number, readiness } of pulls) {
    const { held, messages } = withProgressStore(harness.databasePath, database => ({
      held: listHeldTickets(database).find(ticket => ticket.ticketNumber === ticketNumber),
      messages: listStreamMessages(database, ticketNumber),
    }));
    const session = streams.find(({ saved }) => saved.stream === held?.stream)?.session;
    const isIdle = session?.pid !== undefined && !session.isWorking && !session.hasBackgroundWork;

    if (isIdle && messages.length === 0) {
      const message =
        readiness === 'conflict'
          ? writeConflictMessage(ticketNumber)
          : writeFailedCheckMessage(ticketNumber, number);
      tellStream(harness, ticketNumber, message);
      withProgressStore(harness.databasePath, database => markReadinessTold(database, number));
    }
  }
}
