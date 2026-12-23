import { readTicketOutcome, writeNewsMessage, type TicketOutcome } from './github-news.domain';
import { readGitHubOverview, readTicketNews, type GitHubOverview } from './github-news';
import { freeHeldStream } from './harness';
import type { Harness } from './harness.domain';
import { describeHarnessError } from './harness.error';
import {
  listHeldTickets,
  readNewsTimes,
  saveNewsSeenAt,
  withProgressStore,
} from './progress-store';
import { listStreamSessions } from './session-store';
import { startFreeStreams } from './start-harness';
import { stopTaggedPrograms } from './stop-streams';
import {
  chooseStepWithNews,
  type SessionStep,
  type StreamWithSession,
} from './stream-session.domain';
import {
  chooseStreamStep,
  deliverNews,
  readStreams,
  saveRunningWork,
  takeStreamStep,
} from './stream-sessions';

const STEP_RESULTS: Record<SessionStep, string> = {
  leave: 'left alone',
  wake: 'woken, because its session was not running',
  restart: 'restarted, to connect it to the phone',
};

const NEWS_RESULT = 'woken with news from GitHub';
const QUIET: TicketOutcome = { kind: 'quiet' };

interface StreamNews {
  outcome: TicketOutcome;
  ticketNumber: number | undefined;
  lines: string[];
}

export async function checkStreams(harness: Harness): Promise<string[]> {
  const streams = await readStreams(harness);
  const overview = await readOverview(harness);
  const lines: string[] = [...overview.lines];

  for (const stream of streams) {
    const streamLines = await checkStream(harness, stream, overview.overview);
    lines.push(...streamLines);
  }

  const startLines = await startFreeStreams(harness);
  const stoppedCount = await stopLeftoverPrograms(harness);
  const leftoverLines = stoppedCount === 0 ? [] : [`Leftover programs stopped: ${stoppedCount}`];
  return [...lines, ...startLines, ...leftoverLines];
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
  const news = await readStreamNews(harness, stream, overview);
  const { outcome } = news;
  const newsLines = news.lines.map(line => `${label}: ${line}`);

  try {
    if (outcome.kind === 'free') {
      await freeHeldStream(harness, stream.saved.stream, [stream]);
      return [...newsLines, `${label}: freed, because ${outcome.reason}`];
    }

    const stepLines = await takeSessionStep(harness, stream, news);
    return [...newsLines, ...stepLines.map(line => `${label}: ${line}`)];
  } catch (error) {
    const reason = describeHarnessError(error);
    return [...newsLines, `${label}: ${reason}`];
  }
}

async function takeSessionStep(
  harness: Harness,
  stream: StreamWithSession,
  { outcome, ticketNumber }: StreamNews
): Promise<string[]> {
  saveRunningWork(harness, stream);
  const sessionStep = await chooseStreamStep(harness, stream);
  const hasNews = outcome.kind === 'news';
  const step = chooseStepWithNews(sessionStep, { session: stream.session, hasNews });

  if (step !== 'deliver' || outcome.kind !== 'news') {
    await takeStreamStep(harness, stream, sessionStep);
    return sessionStep === 'leave' ? [] : [STEP_RESULTS[sessionStep]];
  }

  const delivery = await deliverNews(harness, stream.saved, writeNewsMessage(outcome.links));

  if (delivery === 'busy') {
    return [];
  }

  markNewsSeen(harness, ticketNumber, outcome.newestAt);
  return sessionStep === 'wake' ? [`${STEP_RESULTS.wake}, with news from GitHub`] : [NEWS_RESULT];
}

async function readStreamNews(
  harness: Harness,
  { saved }: StreamWithSession,
  overview: GitHubOverview | undefined
): Promise<StreamNews> {
  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const held = heldTickets.find(ticket => ticket.stream === saved.stream);

  if (held === undefined || overview === undefined) {
    return { outcome: QUIET, ticketNumber: held?.ticketNumber, lines: [] };
  }

  const { ticketNumber } = held;

  try {
    const times = withProgressStore(harness.databasePath, database =>
      readNewsTimes(database, ticketNumber)
    );
    const view = { developerAccount: harness.settings.developerAccount, ...times };
    const news = await readTicketNews(harness, overview, { ticketNumber, view });
    return { outcome: readTicketOutcome(news, view), ticketNumber, lines: [] };
  } catch (error) {
    return { outcome: QUIET, ticketNumber, lines: [describeHarnessError(error)] };
  }
}

function markNewsSeen(harness: Harness, ticketNumber: number | undefined, newestAt: string): void {
  if (ticketNumber === undefined) {
    return;
  }

  withProgressStore(harness.databasePath, database =>
    saveNewsSeenAt(database, ticketNumber, newestAt)
  );
}

async function stopLeftoverPrograms(harness: Harness): Promise<number> {
  const sessions = withProgressStore(harness.databasePath, listStreamSessions);
  const currentTags = new Set(sessions.map(session => session.tag));
  return stopTaggedPrograms(harness, tag => !currentTags.has(tag));
}
