import { readTicketOutcome, writePostsMessage, type TicketOutcome } from './github-posts.domain';
import { readGitHubOverview, readTicketActivity, type GitHubOverview } from './github-posts';
import { writeReplyCommand } from './github-reply';
import { removeLeftoverContainers } from './containers';
import { freeHeldStream } from './harness';
import { readPlaces } from './place-store';
import { COMPUTER_NAMES, listComputers } from './stream-place.domain';
import type { Harness } from './harness.domain';
import { describeHarnessError } from './harness.error';
import {
  listHeldTickets,
  readPostTimes,
  savePostsSeenAt,
  withProgressStore,
} from './progress-store';
import { listStreamSessions } from './session-store';
import { startFreeStreams } from './start-harness';
import { stopTaggedPrograms } from './stop-streams';
import {
  chooseStepWithPosts,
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

const STEP_RESULTS: Record<SessionStep, string> = {
  leave: 'left alone',
  wake: 'woken, because its session was not running',
  restart: 'restarted, to connect it to the phone',
};

const POSTS_RESULT = 'woken with new posts from GitHub';
const QUIET: TicketOutcome = { kind: 'quiet' };

interface StreamActivity {
  outcome: TicketOutcome;
  ticketNumber: number | undefined;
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
  const computers = listComputers(readPlaces(harness));
  const removals = computers.map(async computer => {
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
  { outcome, ticketNumber }: StreamActivity
): Promise<string[]> {
  saveRunningWork(harness, stream);
  const sessionStep = await chooseStreamStep(harness, stream);
  const hasNewPosts = outcome.kind === 'posts';
  const step = chooseStepWithPosts(sessionStep, { session: stream.session, hasNewPosts });

  if (step !== 'deliver' || outcome.kind !== 'posts') {
    await takeStreamStep(harness, stream, sessionStep);
    return sessionStep === 'leave' ? [] : [STEP_RESULTS[sessionStep]];
  }

  const delivery = await deliverMessage(
    harness,
    stream.saved,
    writePostsMessage(outcome.posts, writeReplyCommand(harness))
  );

  if (delivery === 'busy') {
    return [];
  }

  markPostsSeen(harness, ticketNumber, outcome.newestAt);
  return sessionStep === 'wake'
    ? [`${STEP_RESULTS.wake}, with new posts from GitHub`]
    : [POSTS_RESULT];
}

async function readStreamActivity(
  harness: Harness,
  { saved }: StreamWithSession,
  overview: GitHubOverview | undefined
): Promise<StreamActivity> {
  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const held = heldTickets.find(ticket => ticket.stream === saved.stream);

  if (held === undefined || overview === undefined) {
    return { outcome: QUIET, ticketNumber: held?.ticketNumber, lines: [] };
  }

  const { ticketNumber } = held;

  try {
    const times = withProgressStore(harness.databasePath, database =>
      readPostTimes(database, ticketNumber)
    );
    const view = { developerAccount: harness.settings.developerAccount, ...times };
    const activity = await readTicketActivity(harness, overview, { ticketNumber, view });
    return { outcome: readTicketOutcome(activity, view), ticketNumber, lines: [] };
  } catch (error) {
    return { outcome: QUIET, ticketNumber, lines: [describeHarnessError(error)] };
  }
}

function markPostsSeen(harness: Harness, ticketNumber: number | undefined, newestAt: string): void {
  if (ticketNumber === undefined) {
    return;
  }

  withProgressStore(harness.databasePath, database =>
    savePostsSeenAt(database, ticketNumber, newestAt)
  );
}

async function stopLeftoverPrograms(harness: Harness): Promise<number> {
  const sessions = withProgressStore(harness.databasePath, listStreamSessions);
  const currentTags = new Set(sessions.map(session => session.tag));
  return stopTaggedPrograms(harness, tag => !currentTags.has(tag));
}
