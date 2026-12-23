import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import type { PullRequestSummary } from '../../../harness/github-posts.domain';
import type { Harness } from '../../../harness/harness.domain';
import { withProgressStore } from '../../../harness/progress-store';
import { startHarness } from '../../../harness/start-harness';
import {
  changeFakeSession,
  createHarness,
  listClaudeCalls,
  listFakeSessions,
  printTickets,
} from './harness';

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
  const harness = await createHarness(printTickets(titles));
  await startHarness(harness);
  const sessions = await listFakeSessions(harness);
  const idle = { state: 'done', startedAt: 0 };
  await Promise.all(sessions.map(session => changeFakeSession(harness, session.name, idle)));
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

export async function listGitHubReplies(
  harness: Harness
): Promise<{ path: string; body: string }[]> {
  const repliesPath = join(dirname(harness.sessionRecordsFolder), 'github-replies.jsonl');
  const text = await readFile(repliesPath, 'utf8').catch(() => '');
  const lines = text.split('\n').filter(line => line !== '');
  return lines.map(line => JSON.parse(line) as { path: string; body: string });
}
