import { join } from 'node:path';

import {
  findFinishedTicket,
  readFinishedTicket,
  removeFinishedTicket,
  saveFinishedTicket,
  saveSessionTold,
  type FinishedTicket,
} from './finished-tickets';
import { readTicketActivity, type GitHubOverview } from './github-posts';
import {
  findFinishReason,
  readTicketOutcome,
  writePostsMessage,
  type TicketOutcome,
} from './github-posts.domain';
import { writeReplyCommand } from './github-reply';
import { writeAnswerMessage } from './hand-tests/hand-test-message.domain';
import { readHandTest } from './hand-tests/hand-test-store';
import { saveOpenPullRequest } from './hand-tests/open-pull-requests';
import {
  markAnswerDelivered,
  readStreamAnswer,
  type StreamAnswer,
} from './hand-tests/stream-answers';
import {
  listStreamMessages,
  removeStreamMessages,
  type StreamMessage,
} from './hand-tests/stream-messages';
import type { Harness } from './harness.domain';
import { describeHarnessError } from './harness.error';
import {
  inTransaction,
  listHeldTickets,
  readPostTimes,
  restartHold,
  savePostsSeenAt,
  withProgressStore,
} from './progress-store';
import type { StreamWithSession } from './stream-session.domain';

const DONE_SCRIPT = 'tools/harness/run-harness-done.script.ts';
const QUIET: TicketOutcome = { kind: 'quiet' };

export interface StreamActivity {
  outcome: TicketOutcome;
  finished: FinishedTicket | undefined;
  ticketNumber: number | undefined;
  messages: StreamMessage[];
  answer: StreamAnswer | undefined;
  isUpdating: boolean;
  lines: string[];
}

export async function readStreamActivity(
  harness: Harness,
  { saved, session }: StreamWithSession,
  overview: GitHubOverview | undefined
): Promise<StreamActivity> {
  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const held = heldTickets.find(ticket => ticket.stream === saved.stream);

  if (held === undefined) {
    return {
      outcome: QUIET,
      finished: undefined,
      ticketNumber: undefined,
      messages: [],
      answer: undefined,
      isUpdating: false,
      lines: [],
    };
  }

  const { ticketNumber } = held;
  const finished = findFinishedTicket(harness, ticketNumber);
  const news = readHandTestNews(harness, ticketNumber, session?.hasBackgroundWork === true);
  const quiet = { outcome: QUIET, finished, ticketNumber, ...news };

  if (overview === undefined || finished?.isSessionDone === true) {
    return { ...quiet, lines: [] };
  }

  try {
    const times = withProgressStore(harness.databasePath, database =>
      readPostTimes(database, ticketNumber)
    );
    const view = { developerAccount: harness.settings.developerAccount, ...times };
    const activity = await readTicketActivity(harness, overview, { ticketNumber, view });
    const outcome = readTicketOutcome(activity, view);
    const { isTicketClosed, pullRequest } = activity;
    withProgressStore(harness.databasePath, database =>
      saveOpenPullRequest(database, ticketNumber, { pullRequest, isSessionDone: session?.isDone })
    );
    const end = { reason: findFinishReason(activity), isTicketClosed };
    return { ...quiet, outcome, finished: saveFinish(harness, ticketNumber, end), lines: [] };
  } catch (error) {
    return { ...quiet, lines: [describeHarnessError(error)] };
  }
}

export function describeNews(
  harness: Harness,
  { outcome, finished, messages, answer }: StreamActivity
): { news: string; text: string } {
  const parts = messages.map(message => ({ news: 'a hand test message', text: message.text }));

  if (answer !== undefined) {
    parts.push({ news: 'an answer from the developer', text: writeAnswerMessage(answer.text) });
  }

  if (outcome.kind === 'posts') {
    const text = writePostsMessage(outcome.posts, writeReplyCommand(harness));
    parts.push({ news: 'new posts from GitHub', text });
  }

  if (finished?.isSessionTold === false) {
    const text = writeFinishMessage(harness, finished);
    parts.push({ news: 'the end of its ticket', text });
  }

  return {
    news: [...new Set(parts.map(part => part.news))].join(' and '),
    text: parts.map(part => part.text).join('\n\n'),
  };
}

export function markDelivered(
  harness: Harness,
  { outcome, finished, ticketNumber, messages, answer }: StreamActivity
): void {
  withProgressStore(harness.databasePath, database =>
    inTransaction(database, () => {
      removeStreamMessages(database, messages);

      if (answer !== undefined && ticketNumber !== undefined) {
        markAnswerDelivered(database, ticketNumber, answer);
      }

      if (finished !== undefined) {
        saveSessionTold(database, finished.ticketNumber);
      }

      if (outcome.kind === 'posts' && ticketNumber !== undefined) {
        savePostsSeenAt(database, ticketNumber, outcome.newestAt);
      }
    })
  );
}

function saveFinish(
  harness: Harness,
  ticketNumber: number,
  { reason, isTicketClosed }: { reason: string | undefined; isTicketClosed: boolean }
): FinishedTicket | undefined {
  return withProgressStore(harness.databasePath, database =>
    inTransaction(database, () => {
      const saved = readFinishedTicket(database, ticketNumber);

      if (saved?.isSessionDone === true) {
        return saved;
      }

      const isOpenAgain = saved?.isTicketClosed === true && !isTicketClosed;

      if (isOpenAgain) {
        restartHold(database, ticketNumber);
      }

      if (reason === undefined || isOpenAgain) {
        removeFinishedTicket(database, ticketNumber);
        return undefined;
      }

      saveFinishedTicket(database, { ticketNumber, reason, isTicketClosed });
      return readFinishedTicket(database, ticketNumber);
    })
  );
}

function writeFinishMessage(harness: Harness, { ticketNumber, reason }: FinishedTicket): string {
  const command = `${harness.check.path} ${join(harness.repositoryFolder, DONE_SCRIPT)}`;
  return [
    `#${ticketNumber} is finished, because ${reason}.`,
    'The harness cleans up its folder and branches automatically, so clean up nothing yourself.',
    'When a task other than cleanup remains after the merge, do it now.',
    `Then mark this session done with this command:\n${command}`,
    'When the command refuses, follow the harness-done skill.',
  ].join('\n');
}

function readHandTestNews(
  harness: Harness,
  ticketNumber: number,
  hasBackgroundWork: boolean
): Pick<StreamActivity, 'messages' | 'answer' | 'isUpdating'> {
  return withProgressStore(harness.databasePath, database => {
    const answer = readStreamAnswer(database, ticketNumber);
    return {
      messages: listStreamMessages(database, ticketNumber),
      answer: answer?.isDelivered === false && !hasBackgroundWork ? answer : undefined,
      isUpdating: readHandTest(database, ticketNumber)?.app.state === 'updating',
    };
  });
}
