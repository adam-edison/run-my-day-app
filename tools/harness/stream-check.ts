import { readTicketOutcome, writePostsMessage, type TicketOutcome } from './github-posts.domain';
import { readGitHubOverview, readTicketActivity, type GitHubOverview } from './github-posts';
import { writeReplyCommand } from './github-reply';
import { removeLeftoverContainers } from './containers';
import { readHandTest } from './hand-tests/hand-test-store';
import {
  listStreamMessages,
  removeStreamMessages,
  type StreamMessage,
} from './hand-tests/stream-messages';
import { freeHeldStream } from './harness';
import { COMPUTER_NAMES } from './stream-place.domain';
import type { Harness } from './harness.domain';
import { describeHarnessError } from './harness.error';
import {
  inTransaction,
  listHeldTickets,
  readPostTimes,
  savePostsSeenAt,
  withProgressStore,
} from './progress-store';
import { listStreamSessions } from './session-store';
import { startFreeStreams } from './start-harness';
import { stopTaggedPrograms } from './stop-streams';
import {
  chooseStepWithMessage,
  type SessionStep,
  type StreamWithSession,
} from './stream-session.domain';
import {
  chooseStreamStep,
  deliverMessage,
  readPlacedStreams,
  saveRunningWork,
  takeStreamStep,
} from './stream-sessions';
import { listUsedComputers } from './used-computers';

const STEP_RESULTS: Record<SessionStep, string> = {
  leave: 'left alone',
  wake: 'woken, because its session was not running',
  restart: 'restarted, to connect it to the phone',
};

const QUIET: TicketOutcome = { kind: 'quiet' };

interface StreamActivity {
  outcome: TicketOutcome;
  ticketNumber: number | undefined;
  messages: StreamMessage[];
  isUpdating: boolean;
  lines: string[];
}

export async function checkStreams(harness: Harness): Promise<string[]> {
  const streams = await readPlacedStreams(harness);
  const overview = await readOverview(harness);
  const lines: string[] = [...overview.lines];

  for (const stream of streams) {
    const streamLines = await checkStream(harness, stream, overview.overview);
    lines.push(...streamLines);
  }

  const startLines = await startFreeStreams(harness);
  const stoppedCount = await stopLeftoverPrograms(harness);
  const leftoverLines = stoppedCount === 0 ? [] : [`Leftover programs stopped: ${stoppedCount}`];
  const containerLines = await removeOldContainers(harness);
  return [...lines, ...startLines, ...leftoverLines, ...containerLines];
}

async function removeOldContainers(harness: Harness): Promise<string[]> {
  const removals = listUsedComputers(harness).map(async computer => {
    const name = COMPUTER_NAMES[computer];

    try {
      const count = await removeLeftoverContainers(harness, computer);
      return count === 0 ? [] : [`Leftover containers removed on the ${name}: ${count}`];
    } catch (error) {
      return [`Leftover containers were not checked. ${describeHarnessError(error)}`];
    }
  });
  const lines = await Promise.all(removals);
  return lines.flat();
}

async function readOverview(
  harness: Harness
): Promise<{ overview: GitHubOverview | undefined; lines: string[] }> {
  try {
    return { overview: await readGitHubOverview(harness), lines: [] };
  } catch (error) {
    return { overview: undefined, lines: [describeHarnessError(error)] };
  }
}

async function checkStream(
  harness: Harness,
  stream: StreamWithSession,
  overview: GitHubOverview | undefined
): Promise<string[]> {
  const label = `Stream ${stream.saved.stream}`;
  const activity = await readStreamActivity(harness, stream, overview);
  const { outcome } = activity;
  const activityLines = activity.lines.map(line => `${label}: ${line}`);

  try {
    if (outcome.kind === 'free') {
      await freeHeldStream(harness, stream.saved.stream, [stream]);
      return [...activityLines, `${label}: freed, because ${outcome.reason}`];
    }

    const stepLines = await takeSessionStep(harness, stream, activity);
    return [...activityLines, ...stepLines.map(line => `${label}: ${line}`)];
  } catch (error) {
    const reason = describeHarnessError(error);
    return [...activityLines, `${label}: ${reason}`];
  }
}

async function takeSessionStep(
  harness: Harness,
  stream: StreamWithSession,
  activity: StreamActivity
): Promise<string[]> {
  saveRunningWork(harness, stream);
  const sessionStep = await chooseStreamStep(harness, stream);
  const { news, text } = describeNews(harness, activity);
  const hasMessage = news !== '' && !activity.isUpdating;
  const step = chooseStepWithMessage(sessionStep, { session: stream.session, hasMessage });

  if (step !== 'deliver') {
    await takeStreamStep(harness, stream, sessionStep);
    return sessionStep === 'leave' ? [] : [STEP_RESULTS[sessionStep]];
  }

  const delivery = await deliverMessage(harness, stream.saved, text);

  if (delivery === 'busy') {
    return [];
  }

  markDelivered(harness, activity);
  return [sessionStep === 'wake' ? `${STEP_RESULTS.wake}, with ${news}` : `woken with ${news}`];
}

function describeNews(
  harness: Harness,
  { outcome, messages }: StreamActivity
): { news: string; text: string } {
  const parts = messages.map(message => ({ news: 'a hand test message', text: message.text }));

  if (outcome.kind === 'posts') {
    const text = writePostsMessage(outcome.posts, writeReplyCommand(harness));
    parts.push({ news: 'new posts from GitHub', text });
  }

  return {
    news: [...new Set(parts.map(part => part.news))].join(' and '),
    text: parts.map(part => part.text).join('\n\n'),
  };
}

async function readStreamActivity(
  harness: Harness,
  { saved }: StreamWithSession,
  overview: GitHubOverview | undefined
): Promise<StreamActivity> {
  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const held = heldTickets.find(ticket => ticket.stream === saved.stream);

  if (held === undefined) {
    return { outcome: QUIET, ticketNumber: undefined, messages: [], isUpdating: false, lines: [] };
  }

  const { ticketNumber } = held;
  const quiet = { outcome: QUIET, ticketNumber, ...readHandTestNews(harness, ticketNumber) };

  if (overview === undefined) {
    return { ...quiet, lines: [] };
  }

  try {
    const times = withProgressStore(harness.databasePath, database =>
      readPostTimes(database, ticketNumber)
    );
    const view = { developerAccount: harness.settings.developerAccount, ...times };
    const activity = await readTicketActivity(harness, overview, { ticketNumber, view });
    return { ...quiet, outcome: readTicketOutcome(activity, view), lines: [] };
  } catch (error) {
    return { ...quiet, lines: [describeHarnessError(error)] };
  }
}

function readHandTestNews(
  harness: Harness,
  ticketNumber: number
): Pick<StreamActivity, 'messages' | 'isUpdating'> {
  return withProgressStore(harness.databasePath, database => ({
    messages: listStreamMessages(database, ticketNumber),
    isUpdating: readHandTest(database, ticketNumber)?.app.state === 'updating',
  }));
}

function markDelivered(
  harness: Harness,
  { outcome, ticketNumber, messages }: StreamActivity
): void {
  withProgressStore(harness.databasePath, database =>
    inTransaction(database, () => {
      removeStreamMessages(database, messages);

      if (outcome.kind === 'posts' && ticketNumber !== undefined) {
        savePostsSeenAt(database, ticketNumber, outcome.newestAt);
      }
    })
  );
}

async function stopLeftoverPrograms(harness: Harness): Promise<number> {
  const sessions = withProgressStore(harness.databasePath, listStreamSessions);
  const currentTags = new Set(sessions.map(session => session.tag));
  return stopTaggedPrograms(harness, tag => !currentTags.has(tag));
}
