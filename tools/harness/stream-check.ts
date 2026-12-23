import { readTicketOutcome, writeNewsMessage, type TicketOutcome } from './github-news.domain';
import { readGitHubOverview, readTicketNews, type GitHubOverview } from './github-news';
import { freeStreamByNumber } from './harness';
import type { Harness } from './harness.domain';
import { describeHarnessError } from './harness.error';
import {
  listHeldTickets,
  readNewsSeenAt,
  saveNewsSeenAt,
  withProgressStore,
} from './progress-store';
import { listStreamSessions } from './session-store';
import { startFreeStreams } from './start-harness';
import { stopTaggedPrograms } from './stop-streams';
import type { SessionStep, StreamWithSession } from './stream-session.domain';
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
      await freeStreamByNumber(harness, String(stream.saved.stream));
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
  const step = await chooseStreamStep(harness, stream);
  const message = outcome.kind === 'news' ? writeNewsMessage(outcome.urls) : undefined;
  const isIdle = stream.session?.pid !== undefined && !stream.session.isWorking;

  const canDeliver = step === 'wake' || (step === 'leave' && isIdle);

  if (message === undefined || !canDeliver) {
    await takeStreamStep(harness, stream, step);
    return step === 'leave' ? [] : [STEP_RESULTS[step]];
  }

  await deliverNews(harness, stream, message);
  markNewsSeen(harness, ticketNumber, outcome);
  return step === 'wake' ? [`${STEP_RESULTS.wake}, with news from GitHub`] : [NEWS_RESULT];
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
    const seenAt = withProgressStore(harness.databasePath, database =>
      readNewsSeenAt(database, ticketNumber)
    );
    const news = await readTicketNews(harness, overview, { ticketNumber, seenAt });
    const { developerAccount } = harness.settings;
    const outcome = readTicketOutcome(news, { developerAccount, seenAt });
    return { outcome, ticketNumber, lines: [] };
  } catch (error) {
    return { outcome: QUIET, ticketNumber, lines: [describeHarnessError(error)] };
  }
}

function markNewsSeen(
  harness: Harness,
  ticketNumber: number | undefined,
  outcome: TicketOutcome
): void {
  if (ticketNumber === undefined || outcome.kind !== 'news') {
    return;
  }

  const { newestAt } = outcome;
  withProgressStore(harness.databasePath, database =>
    saveNewsSeenAt(database, ticketNumber, newestAt)
  );
}

async function stopLeftoverPrograms(harness: Harness): Promise<number> {
  const sessions = withProgressStore(harness.databasePath, listStreamSessions);
  const currentTags = new Set(sessions.map(session => session.tag));
  return stopTaggedPrograms(harness, tag => !currentTags.has(tag));
}
