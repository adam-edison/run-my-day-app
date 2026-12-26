import type { Harness } from '../../../harness/harness.domain';
import { makeIssue } from '../github/answers';
import { listChanges, PROJECT_ITEMS_PATH } from '../github/connected-github';
import { answerGitHub, createHarness, findFakeGitHub } from './harness';
import { makeBuildOrder } from './project-items';

const RUNS_PATH = 'actions/workflows/browser-tests.yaml/runs';

export function makeFlakyNotes(...headers: string[]): object[] {
  const listed = headers.map(header => `    [chromium] › ${header} `);
  const summary = {
    annotation_level: 'notice',
    title: '🎭 Playwright Run Summary',
    message: [`  ${headers.length} flaky`, ...listed, '  3 passed (1.2m)'].join('\n'),
  };
  const failures = headers.map(header => ({
    annotation_level: 'failure',
    title: `[chromium] › ${header}`,
    message: `  1) [chromium] › ${header} \n\n    Error: no task`,
  }));
  return [summary, ...failures];
}

export function answerRun(
  harness: Harness,
  id: number,
  { notes, job = 'Browser tests on main' }: { notes: object[]; job?: string }
): void {
  const run = { id, run_attempt: 1, html_url: `https://github.com/o/r/actions/runs/${id}` };
  answerGitHub(harness, {
    [RUNS_PATH]: { total_count: 1, workflow_runs: [run] },
    [`actions/runs/${id}/jobs`]: { total_count: 1, jobs: [{ id: id * 10, name: job }] },
    [`check-runs/${id * 10}/annotations`]: notes,
  });
}

export async function createHarnessWithTickets(titles: Record<number, string>): Promise<Harness> {
  const harness = await createHarness(makeBuildOrder(titles));
  answerGitHub(harness, {
    labels: [{ name: 'area: tests' }],
    milestones: [
      { number: 1, title: '1. Cleanup', open_issues: 0 },
      { number: 3, title: '3. Alpha 0', open_issues: 2 },
    ],
    'POST issues': makeIssue(801),
    [`POST ${PROJECT_ITEMS_PATH}`]: { id: 9801, node_id: 'item-node-801' },
  });
  return harness;
}

export function listFiledTickets(harness: Harness): { title: string; body: string }[] {
  const posts = listChanges(findFakeGitHub(harness)).filter(({ path }) => path === 'issues');
  return posts.map(({ body }) => body as { title: string; body: string });
}

export function listComments(harness: Harness): { path: string; body: string }[] {
  const changes = listChanges(findFakeGitHub(harness));
  const comments = changes.filter(({ path }) => path.endsWith('/comments'));
  return comments.map(({ path, body }) => ({ path, body: (body as { body: string }).body }));
}
