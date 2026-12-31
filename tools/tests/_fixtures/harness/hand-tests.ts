import { once } from 'node:events';
import { writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';

import { onTestFinished } from 'vitest';

import type { HandTestApp, ListedHandTest } from '../../../harness/hand-tests/hand-test.domain';
import { readHandTest } from '../../../harness/hand-tests/hand-test-store';
import { listOpenPullRequests } from '../../../harness/hand-tests/open-pull-requests';
import { startPageServer } from '../../../harness/hand-tests/page-server';
import { updateMergeReadiness } from '../../../harness/hand-tests/merge-readiness-updates';
import {
  publishHandTest,
  type PublishOptions,
} from '../../../harness/hand-tests/publish-hand-test';
import type { Harness } from '../../../harness/harness.domain';
import { withProgressStore } from '../../../harness/progress-store';
import { checkStreams } from '../../../harness/stream-check';
import { runGit } from '../secret-scan-folders';
import { makeGitHubPull, makePullReadinessAnswer, startIdleStreams } from './github';
import { answerGitHub, changeFakeSession } from './harness';
import { writeLastMessage } from './transcripts';

export const TWO_CASES = [
  '## Hand test for #38: Scan folders',
  'Setup:',
  '1. Sign in.',
  '### 1. Scan a folder',
  'Steps:',
  '1. Scan the folder.',
  'Expected:',
  '- Its songs show.',
  '### 2. Empty a folder',
  'Steps:',
  '1. Empty the folder.',
  'Expected:',
  '- No song shows.',
].join('\n');

const BRANCH = '38-scan-folders';

export async function startWithTicketBranch(
  titles: Record<number, string> = { 38: 'Scan folders' }
): Promise<{ harness: Harness; folder: string }> {
  const harness = await startIdleStreams(titles);
  const folder = `${harness.cloneFolderPrefix}1`;
  runGit(harness.repositoryFolder, ['branch', '--move', '--force', 'main']);
  runGit(folder, ['config', 'user.name', 'Test']);
  runGit(folder, ['config', 'user.email', 'test@example.com']);
  runGit(folder, ['config', 'commit.gpgSign', 'false']);
  await writeFile(join(folder, '.git/info/exclude'), 'node_modules/\nworking-files/\n');
  runGit(folder, ['fetch', '--quiet', 'origin']);
  runGit(folder, ['switch', '--quiet', '--create', BRANCH, 'origin/main']);
  runGit(folder, ['push', '--quiet', '--set-upstream', 'origin', BRANCH]);
  return { harness, folder };
}

export async function startWithOpenPullRequest(
  pullAddress: string
): Promise<{ harness: Harness; address: string }> {
  const { harness } = await startWithTicketBranch();
  answerGitHub(harness, {
    pulls: [makeGitHubPull(pullAddress)],
    'POST graphql': makePullReadinessAnswer('MERGEABLE', 'SUCCESS'),
  });
  await checkStreams(harness);
  await updateMergeReadiness(harness);
  return { harness, address: await openPage(harness) };
}

export async function publishText(
  harness: Harness,
  text: string,
  options: Partial<PublishOptions> = {}
): Promise<string> {
  const body = `# Working comment\n\n${text}\n\n<!-- run-my-day-harness -->`;
  const comment = {
    user: { login: 'developer' },
    body,
    created_at: '2026-01-02T00:00:00Z',
    html_url: 'https://github.com/o/r/issues/38#issuecomment-1',
  };
  answerGitHub(harness, { 'issues/38/comments': [comment] });
  return publishHandTest(harness, `${harness.cloneFolderPrefix}1`, {
    needsApp: true,
    casesToRepeat: [],
    ...options,
  });
}

export async function openPage(harness: Harness): Promise<string> {
  const server = await startPageServer(harness);
  const { port } = server.address() as AddressInfo;
  onTestFinished(async () => {
    server.close();
    server.closeAllConnections();
    await once(server, 'close');
  });
  return `http://localhost:${port}`;
}

export async function sendToPage(
  address: string,
  path: string,
  { method, body, origin = address }: { method: string; body: string | Buffer; origin?: string }
): Promise<{ status: number; answer: Record<string, unknown> }> {
  const content = typeof body === 'string' ? body : new Uint8Array(body);
  const response = await fetch(`${address}${path}`, {
    method,
    body: content,
    headers: { origin },
  });
  return { status: response.status, answer: (await response.json()) as Record<string, unknown> };
}

export async function markCase(
  address: string,
  test: ListedHandTest,
  { number, result, notes = '' }: { number: number; result: string; notes?: string }
): Promise<void> {
  const key = test.cases[number - 1]?.key ?? '';
  const body = JSON.stringify({ result, notes });
  await sendToPage(address, `/api/tests/38/cases/${key}`, { method: 'PUT', body });
}

export async function submitTest(address: string, { revision }: ListedHandTest): Promise<number> {
  const body = JSON.stringify({ revision });
  const { status } = await sendToPage(address, '/api/tests/38/submission', {
    method: 'POST',
    body,
  });
  return status;
}

export function findHandTest(harness: Harness): ListedHandTest | undefined {
  return withProgressStore(harness.databasePath, database => readHandTest(database, 38));
}

export function requireHandTest(harness: Harness): ListedHandTest {
  const handTest = findHandTest(harness);

  if (handTest === undefined) {
    throw new Error('The page has no hand test of #38');
  }

  return handTest;
}

export function readApp(harness: Harness): HandTestApp {
  return requireHandTest(harness).app;
}

export function listReadiness({ databasePath }: Harness): string[] {
  const pulls = withProgressStore(databasePath, listOpenPullRequests);
  return pulls.map(({ readiness }) => readiness);
}

export async function submitDuringBackgroundWork(
  sessionName: string,
  lastMessageAt: string
): Promise<Harness> {
  const { harness } = await startWithTicketBranch();
  await publishText(harness, TWO_CASES);
  const address = await openPage(harness);
  await writeLastMessage(harness, { sessionName, writtenAt: lastMessageAt });
  await changeFakeSession(harness, sessionName, { state: 'done', status: 'busy', startedAt: 0 });
  await markCase(address, requireHandTest(harness), { number: 1, result: 'failed' });
  await submitTest(address, requireHandTest(harness));
  return harness;
}
