import { removeLeftoverContainers } from './containers';
import { endDoneSessions } from './done-session';
import { readGitHubOverview, type GitHubOverview } from './github-posts';
import type { Harness } from './harness.domain';
import { describeHarnessError } from './harness.error';
import { withProgressStore } from './progress-store';
import { listStreamSessions } from './session-store';
import { startWaitingBuilds } from './start-build';
import { startFreeStreams } from './start-harness';
import { stopTaggedPrograms } from './stop-streams';
import {
  describeNews,
  markDelivered,
  readStreamActivity,
  type StreamActivity,
} from './stream-activity';
import { COMPUTER_NAMES } from './stream-place.domain';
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

export async function checkStreams(harness: Harness): Promise<string[]> {
  const doneLines = await endDoneSessions(harness);
  const streams = await readPlacedStreams(harness);
  const overview = await readOverview(harness);
  startWaitingBuilds(harness);
  const lines: string[] = [...doneLines, ...overview.lines];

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
  const activityLines = activity.lines.map(line => `${label}: ${line}`);

  if (activity.finished?.isSessionDone === true) {
    return activityLines;
  }

  try {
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

async function stopLeftoverPrograms(harness: Harness): Promise<number> {
  const sessions = withProgressStore(harness.databasePath, listStreamSessions);
  const currentTags = new Set(sessions.map(session => session.tag));
  return stopTaggedPrograms(harness, tag => !currentTags.has(tag));
}
