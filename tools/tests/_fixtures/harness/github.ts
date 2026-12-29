import type { PullRequestSummary } from '../../../harness/github-posts.domain';
import type { Harness } from '../../../harness/harness.domain';
import { withProgressStore } from '../../../harness/progress-store';
import { startHarness } from '../../../harness/start-harness';
import {
  changeFakeSession,
  createHarness,
  findFakeGitHub,
  listClaudeCalls,
  listFakeSessions,
} from './harness';
import { makeBuildOrder } from './project-items';

const MILLISECONDS_PER_MINUTE = 60_000;
const EARLIER_HOLD = '2026-01-01T00:00:00.000Z';

export function minutesFromNow(minutes: number): string {
  return new Date(Date.now() + minutes * MILLISECONDS_PER_MINUTE).toISOString();
}

export function makeGitHubComment(login: string, url: string, body = 'Please rename it.'): object {
  return { user: { login }, body, created_at: minutesFromNow(-1), html_url: url };
}

export function makeGitHubPull(url: string, changes: object = {}): object {
  return {
    number: 801,
    user: { login: 'developer' },
    head: { ref: '38-scan-folders' },
    state: 'open',
    merged_at: null,
    closed_at: null,
    html_url: url,
    ...changes,
  };
}

export function makePullReadinessAnswer(
  mergeable: 'MERGEABLE' | 'CONFLICTING' | 'UNKNOWN',
  checks: 'SUCCESS' | 'PENDING' | 'FAILURE' | null,
  commit = 'abc123'
): object {
  const statusCheckRollup = checks === null ? null : { state: checks };
  const commits = { nodes: [{ commit: { statusCheckRollup } }] };
  const nodes = [{ number: 801, mergeable, headRefOid: commit, commits }];
  return { data: { repository: { pullRequests: { nodes } } } };
}

export function makeMergedGitHubPull(url: string): object {
  const mergedAt = minutesFromNow(-1);
  return makeGitHubPull(url, { state: 'closed', merged_at: mergedAt, closed_at: mergedAt });
}

export function makePullRequestSummary(changes: Partial<PullRequestSummary>): PullRequestSummary {
  return {
    number: 801,
    author: 'developer',
    branch: '38-scan-folders',
    isOpen: true,
    isMerged: false,
    closedAt: null,
    url: 'https://github.com/o/r/pull/801',
    ...changes,
  };
}

export async function startIdleStreams(titles: Record<number, string>): Promise<Harness> {
  const harness = await createHarness(makeBuildOrder(titles));
  await startHarness(harness);
  const sessions = await listFakeSessions(harness);
  const idle = { state: 'done', startedAt: 0 };

  for (const session of sessions) {
    await changeFakeSession(harness, session.name, idle);
  }

  withProgressStore(harness.databasePath, database => {
    const moveBack = database.prepare('UPDATE ticket_post_times SET held_at = ?, seen_at = ?');
    moveBack.run(EARLIER_HOLD, EARLIER_HOLD);
  });
  return harness;
}

export async function readLastMessage(harness: Harness): Promise<string | undefined> {
  const launches = await listClaudeCalls(harness, '--bg');
  return launches.at(-1)?.at(-1);
}

export function listGitHubReplies(harness: Harness): { path: string; body: string }[] {
  const { requests } = findFakeGitHub(harness);
  const replies = requests.filter(({ method }) => method === 'POST');
  return replies.map(({ path, body }) => ({ path, body: (body as { body: string }).body }));
}
