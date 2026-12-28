import { findChatAddress } from '../claude-sessions';
import type { PageHarness } from '../harness.domain';
import { listHeldTickets, withProgressStore } from '../progress-store';
import { listStreamSessions } from '../session-store';
import type { ClaudeSession } from '../stream-session.domain';
import type { ListedHandTest, ResultsProgress, TestInList } from './hand-test.domain';
import { listStreamMessages } from './stream-messages';

type ResultsState = Pick<TestInList, 'progress' | 'chatAddress'>;

interface TicketStream {
  session: ClaudeSession | undefined;
  hasMessages: boolean;
}

export async function readResultsState(
  harness: PageHarness,
  ticketNumber: number,
  { test, sessions }: { test: ListedHandTest | undefined; sessions: ClaudeSession[] }
): Promise<ResultsState> {
  const stream = findStream(harness, ticketNumber, sessions);
  const { session } = stream;
  const chatAddress =
    session?.pid === undefined ? undefined : await findChatAddress(harness, session.pid);
  const hasResults = test?.isWaiting === false && test.submission !== undefined;
  const progress = hasResults ? chooseProgress(stream) : undefined;
  return { progress, chatAddress };
}

export function findStream(
  harness: PageHarness,
  ticketNumber: number,
  sessions: ClaudeSession[]
): TicketStream {
  const { messages, held, savedSessions } = withProgressStore(harness.databasePath, database => ({
    messages: listStreamMessages(database, ticketNumber),
    held: listHeldTickets(database).find(ticket => ticket.ticketNumber === ticketNumber),
    savedSessions: listStreamSessions(database),
  }));
  const saved = savedSessions.find(({ stream }) => stream === held?.stream);
  const session = sessions.find(({ sessionId }) => sessionId === saved?.sessionId);
  return { session, hasMessages: messages.length > 0 };
}

function chooseProgress({ session, hasMessages }: TicketStream): ResultsProgress | undefined {
  if (hasMessages) {
    const isBusy = session?.isWorking === true || session?.hasBackgroundWork === true;
    return isBusy ? 'undeliveredWhileBusy' : 'undelivered';
  }

  if (session?.pid === undefined) {
    return undefined;
  }

  return session.isWorking ? 'working' : 'answered';
}
