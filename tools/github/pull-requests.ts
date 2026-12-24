import { setTimeout as wait } from 'node:timers/promises';

import { askGraphql, FULL_PAGE, type GitHub } from './github-client';
import type { Comment } from './github.domain';
import { explainMissing, GitHubError } from './github.error';
import { readDefaultBranch } from './repository';

const MERGE_ANSWER_TRIES = 10;
const MARK_READY = `
  mutation($pullRequest: ID!) {
    markPullRequestReadyForReview(input: { pullRequestId: $pullRequest }) { clientMutationId }
  }
`;

type PullRequestState = 'open' | 'draft' | 'merged' | 'closed';

export interface PullRequest {
  number: number;
  nodeId: string;
  title: string;
  state: PullRequestState;
  branch: string;
  isFromFork: boolean;
  commit: string;
  base: string;
  url: string;
  body: string;
}

export interface NewPullRequest {
  title: string;
  body: string;
  branch: string;
  isDraft: boolean;
}

export interface ChangedFile {
  path: string;
  status: string;
  added: number;
  removed: number;
}

export interface Review extends Comment {
  state: string;
}

interface PullAnswer {
  number: number;
  node_id: string;
  title: string;
  state: string;
  draft?: boolean;
  merged_at: string | null;
  head: { ref: string; sha: string; repo?: { id: number | bigint } | null };
  base: { ref: string; repo?: { id: number | bigint } };
  html_url: string;
  body: string | null;
}

export async function listPullRequests(
  { octokit, settings }: GitHub,
  { state, branch }: { state: 'open' | 'closed' | 'all'; branch?: string | undefined }
): Promise<PullRequest[]> {
  const { repository } = settings;
  const pulls = await octokit.paginate(octokit.rest.pulls.list, {
    ...repository,
    ...FULL_PAGE,
    state,
    ...(branch === undefined ? {} : { head: `${repository.owner}:${branch}` }),
  });
  return pulls.map(toPullRequest);
}

export async function readPullRequest(github: GitHub, number: number): Promise<PullRequest> {
  return toPullRequest(await requestPull(github, number));
}

export async function openPullRequest(
  github: GitHub,
  { title, body, branch, isDraft }: NewPullRequest
): Promise<PullRequest> {
  const { octokit, settings } = github;
  const base = await readDefaultBranch(github);
  const pull = { ...settings.repository, title, body, head: branch, base, draft: isDraft };
  const { data } = await octokit.rest.pulls.create(pull);
  return toPullRequest(data);
}

export async function editPullRequest(
  { octokit, settings }: GitHub,
  number: number,
  changes: { title?: string; body?: string; state?: 'closed' }
): Promise<PullRequest> {
  const { data } = await explainMissing(
    `pull request #${number}`,
    octokit.rest.pulls.update({ ...settings.repository, pull_number: number, ...changes })
  );
  return toPullRequest(data);
}

export async function markPullRequestReady(github: GitHub, number: number): Promise<PullRequest> {
  const pull = await readPullRequest(github, number);

  if (pull.state !== 'draft') {
    throw new GitHubError(`Pull request #${number} is not a draft. It is ${pull.state}`);
  }

  await askGraphql(github, MARK_READY, { pullRequest: pull.nodeId });
  return pull;
}

export async function listChangedFiles(github: GitHub, number: number): Promise<ChangedFile[]> {
  const { octokit, settings } = github;
  const files = await explainMissing(
    `pull request #${number}`,
    octokit.paginate(octokit.rest.pulls.listFiles, {
      ...settings.repository,
      ...FULL_PAGE,
      pull_number: number,
    })
  );
  return files.map(file => ({
    path: file.filename,
    status: file.status,
    added: file.additions,
    removed: file.deletions,
  }));
}

export async function readDiff({ octokit, settings }: GitHub, number: number): Promise<string> {
  const { data } = await explainMissing(
    `pull request #${number}`,
    octokit.rest.pulls.get({
      ...settings.repository,
      pull_number: number,
      mediaType: { format: 'diff' },
    })
  );
  return String(data);
}

export async function listReviews(github: GitHub, number: number): Promise<Review[]> {
  const { octokit, settings } = github;
  const reviews = await explainMissing(
    `pull request #${number}`,
    octokit.paginate(octokit.rest.pulls.listReviews, {
      ...settings.repository,
      ...FULL_PAGE,
      pull_number: number,
    })
  );
  return reviews.map(review => ({
    id: Number(review.id),
    author: review.user?.login ?? '',
    postedAt: review.submitted_at ?? '',
    url: review.html_url,
    body: review.body,
    state: review.state.toLowerCase().replaceAll('_', ' '),
  }));
}

export async function describeMerge(github: GitHub, number: number): Promise<string> {
  const label = `Pull request #${number}`;

  for (let tries = 0; tries < MERGE_ANSWER_TRIES; tries += 1) {
    const pull = await requestPull(github, number);
    const { state } = toPullRequest(pull);

    if (state === 'merged' || state === 'closed') {
      return `${label} cannot merge. It is already ${state}.`;
    }

    if (pull.mergeable !== null) {
      return `${label} ${describeMergeState(pull.mergeable_state, pull.base.ref)}`;
    }

    await wait(github.access.pauseMilliseconds);
  }

  throw new GitHubError(`GitHub does not know yet whether pull request #${number} can merge`);
}

async function requestPull({ octokit, settings }: GitHub, number: number) {
  const { data } = await explainMissing(
    `pull request #${number}`,
    octokit.rest.pulls.get({ ...settings.repository, pull_number: number })
  );
  return data;
}

function describeMergeState(mergeState: string, base: string): string {
  const descriptions: Record<string, string> = {
    dirty: `cannot merge. It conflicts with ${base}.`,
    draft: 'cannot merge. It is a draft.',
    blocked: 'has no conflict, but it cannot merge yet. A check or a review is missing.',
    behind: `cannot merge yet. It needs the newest ${base}.`,
    unstable: 'can merge, but a check failed or still runs.',
  };
  return descriptions[mergeState] ?? 'can merge.';
}

function toPullRequest(pull: PullAnswer): PullRequest {
  return {
    number: pull.number,
    nodeId: pull.node_id,
    title: pull.title,
    state: readState(pull),
    branch: pull.head.ref,
    isFromFork: pull.head.repo?.id !== pull.base.repo?.id,
    commit: pull.head.sha,
    base: pull.base.ref,
    url: pull.html_url,
    body: pull.body ?? '',
  };
}

function readState({ state, draft, merged_at: mergedAt }: PullAnswer): PullRequestState {
  if (mergedAt !== null) {
    return 'merged';
  }

  if (state === 'closed') {
    return 'closed';
  }

  return draft === true ? 'draft' : 'open';
}
