import { setTimeout as wait } from 'node:timers/promises';

import { FULL_PAGE, type GitHub } from './github-client';
import { readPullRequest, type PullRequest } from './pull-requests';

const PASSED_CONCLUSIONS = ['success', 'neutral', 'skipped'];

type CheckResult = 'passed' | 'failed' | 'running';

export interface Check {
  name: string;
  result: CheckResult;
  url: string;
}

export async function listChecks(github: GitHub, number: number): Promise<Check[]> {
  const { octokit, settings } = github;
  const pull = await readPullRequest(github, number);
  const path = { ...settings.repository, ...FULL_PAGE, ref: chooseNewestCommit(pull) };
  const runs = await octokit.paginate(octokit.rest.checks.listForRef, path);
  const { data } = await octokit.rest.repos.getCombinedStatusForRef(path);
  const runChecks = runs.map(run => ({
    name: run.name,
    result: readRunResult(run.conclusion),
    url: run.html_url ?? '',
  }));
  const statusChecks = data.statuses.map(status => ({
    name: status.context,
    result: readStatusResult(status.state),
    url: status.target_url ?? '',
  }));
  return [...runChecks, ...statusChecks];
}

export async function waitForChecks(
  github: GitHub,
  number: number,
  limitMilliseconds: number
): Promise<Check[]> {
  const endsAt = Date.now() + limitMilliseconds;
  let checks = await listChecks(github, number);

  while (!isFinished(checks) && Date.now() < endsAt) {
    await wait(github.access.pauseMilliseconds);
    checks = await listChecks(github, number);
  }

  return checks;
}

function chooseNewestCommit({ state, isFromFork, branch, commit }: PullRequest): string {
  const isOpen = state === 'open' || state === 'draft';
  return isOpen && !isFromFork ? `heads/${branch}` : commit;
}

function isFinished(checks: Check[]): boolean {
  return checks.length > 0 && checks.every(check => check.result !== 'running');
}

function readRunResult(conclusion: string | null): CheckResult {
  if (conclusion === null) {
    return 'running';
  }

  return PASSED_CONCLUSIONS.includes(conclusion) ? 'passed' : 'failed';
}

function readStatusResult(state: string): CheckResult {
  if (state === 'pending') {
    return 'running';
  }

  return state === 'success' ? 'passed' : 'failed';
}
