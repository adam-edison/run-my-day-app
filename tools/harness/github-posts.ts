import { FULL_PAGE, type GitHub } from '../github/github-client';
import { listBranches, readDefaultBranch } from '../github/repository';
import { isRecord } from '../github/settings-value';
import { readTicket } from '../github/tickets';
import {
  addThreads,
  chooseNewPosts,
  choosePullRequest,
  type CommitPost,
  type GitHubPost,
  type LineComment,
  type PostView,
  type PullRequestSummary,
  type TicketActivity,
} from './github-posts.domain';
import type { Harness } from './harness.domain';
import { isExpectedError } from './harness.error';

type ApiRecord = Record<string, unknown>;

export interface GitHubOverview {
  defaultBranch: string;
  pulls: PullRequestSummary[];
  commitPosts: CommitPost[];
}

export async function readGitHubOverview({ github }: Harness): Promise<GitHubOverview> {
  const { octokit, settings } = github;
  const page = { ...settings.repository, ...FULL_PAGE };
  const defaultBranch = await readDefaultBranch(github);
  const openPulls = await octokit.rest.pulls.list({ ...page, state: 'open' });
  const closedPulls = await octokit.rest.pulls.list({
    ...page,
    state: 'closed',
    sort: 'updated',
    direction: 'desc',
  });
  const commitComments = await octokit.paginate(octokit.rest.repos.listCommitCommentsForRepo, page);
  return {
    defaultBranch,
    pulls: [...openPulls.data, ...closedPulls.data].map(toPullRequest),
    commitPosts: commitComments.flatMap(toCommitPost),
  };
}

export async function readTicketActivity(
  harness: Harness,
  overview: GitHubOverview,
  { ticketNumber, view }: { ticketNumber: number; view: PostView }
): Promise<TicketActivity> {
  const { seenAt } = view;
  const { github } = harness;
  const ticket = await readTicket(github, ticketNumber);
  const ticketPosts = await readComments(github, ticketNumber, seenAt);
  const pullRequest = choosePullRequest(overview.pulls, ticketNumber, view);
  const pullPosts =
    pullRequest === undefined ? [] : await readPullPosts(github, pullRequest, seenAt);
  const commitPosts = await readBranchCommitPosts(github, overview, {
    ticketNumber,
    pullRequest,
    view,
  });
  return {
    isTicketClosed: !ticket.isOpen,
    pullRequest,
    posts: [...ticketPosts, ...pullPosts, ...commitPosts],
  };
}

async function readPullPosts(
  github: GitHub,
  { number }: PullRequestSummary,
  seenAt: string
): Promise<GitHubPost[]> {
  const { octokit, settings } = github;
  const pull = { ...settings.repository, ...FULL_PAGE, pull_number: number };
  const conversation = await readComments(github, number, seenAt);
  const lineComments = await octokit.paginate(octokit.rest.pulls.listReviewComments, pull);
  const linePosts = addThreads(lineComments.flatMap(toLineComment), settings.developerAccount);
  const reviews = await octokit.paginate(octokit.rest.pulls.listReviews, pull);
  const reviewPosts = reviews.flatMap(review => toPost(review, 'submitted_at'));
  const writtenReviews = reviewPosts.filter(review => review.body.trim() !== '');
  return [...conversation, ...linePosts, ...writtenReviews];
}

async function readBranchCommitPosts(
  github: GitHub,
  overview: GitHubOverview,
  {
    ticketNumber,
    pullRequest,
    view,
  }: { ticketNumber: number; pullRequest: PullRequestSummary | undefined; view: PostView }
): Promise<GitHubPost[]> {
  const candidates = chooseNewPosts(overview.commitPosts, view);

  if (candidates.length === 0) {
    return [];
  }

  const branch = pullRequest?.branch ?? (await findTicketBranch(github, ticketNumber));

  if (branch === undefined) {
    return [];
  }

  const branchCommits = await readBranchCommits(github, `${overview.defaultBranch}...${branch}`);
  return candidates.filter(post => branchCommits.has(post.commitId));
}

async function readBranchCommits(
  { octokit, settings }: GitHub,
  range: string
): Promise<Set<string>> {
  try {
    const { data } = await octokit.rest.repos.compareCommitsWithBasehead({
      ...settings.repository,
      basehead: range,
    });
    return new Set(data.commits.map(commit => commit.sha));
  } catch (error) {
    if (!isExpectedError(error)) {
      throw error;
    }

    return new Set();
  }
}

async function findTicketBranch(github: GitHub, ticketNumber: number): Promise<string | undefined> {
  const branches = await listBranches(github);
  return branches.find(name => name.startsWith(`${ticketNumber}-`));
}

async function readComments(
  { octokit, settings }: GitHub,
  number: number,
  seenAt: string
): Promise<GitHubPost[]> {
  const comments = await octokit.paginate(octokit.rest.issues.listComments, {
    ...settings.repository,
    ...FULL_PAGE,
    issue_number: number,
    since: seenAt,
  });
  return comments.flatMap(comment => toPost(comment, 'created_at'));
}

function toPullRequest(pull: ApiRecord): PullRequestSummary {
  const head = isRecord(pull.head) ? pull.head : {};
  return {
    number: Number(pull.number),
    author: readLogin(pull),
    branch: String(head.ref ?? ''),
    isOpen: pull.state === 'open',
    isMerged: typeof pull.merged_at === 'string',
    closedAt: typeof pull.closed_at === 'string' ? pull.closed_at : null,
    url: String(pull.html_url ?? ''),
  };
}

function toPost(record: ApiRecord, timeField: string): GitHubPost[] {
  const postedAt = record[timeField];
  const url = record.html_url;

  if (typeof postedAt !== 'string' || typeof url !== 'string') {
    return [];
  }

  const body = typeof record.body === 'string' ? record.body : '';
  return [{ author: readLogin(record), body, postedAt, url }];
}

function toCommitPost(record: ApiRecord): CommitPost[] {
  const posts = toPost(record, 'created_at');
  const place = describePlace(record);
  return posts.map(post => ({ ...post, place, commitId: String(record.commit_id) }));
}

function toLineComment(record: ApiRecord): LineComment[] {
  const posts = toPost(record, 'created_at');
  const id = Number(record.id);
  const threadId = Number(record.in_reply_to_id ?? id);
  const place = describePlace(record);
  return posts.map(post => ({ ...post, place, id, threadId }));
}

function describePlace(record: ApiRecord): string | undefined {
  if (typeof record.path !== 'string') {
    return undefined;
  }

  const lastLine = record.line ?? record.original_line;

  if (typeof lastLine !== 'number') {
    return record.path;
  }

  const isOlderVersion = typeof record.line !== 'number' || record.side === 'LEFT';
  const firstLine =
    typeof record.line === 'number' ? record.start_line : record.original_start_line;
  const lines =
    typeof firstLine === 'number' && firstLine !== lastLine
      ? `lines ${firstLine} to ${lastLine}`
      : `line ${lastLine}`;
  return `${record.path}, ${lines}${isOlderVersion ? ' of an older version' : ''}`;
}

function readLogin(record: ApiRecord): string {
  const user = isRecord(record.user) ? record.user : {};
  return typeof user.login === 'string' ? user.login : '';
}
