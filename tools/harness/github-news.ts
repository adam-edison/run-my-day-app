import {
  chooseNewPosts,
  choosePullRequest,
  type CommitPost,
  type GitHubPost,
  type NewsView,
  type PullRequestSummary,
  type TicketNews,
} from './github-news.domain';
import type { Harness } from './harness.domain';
import { HarnessError } from './harness.error';
import { runOutsideProgram } from './outside-program';

const REPOSITORY_PATH = 'repos/{owner}/{repo}';
const PULL_REQUEST_PAGE = 'pulls?state=all&per_page=100';
const UNREADABLE = 'Cannot read the news on GitHub';

type ApiRecord = Record<string, unknown>;

export interface GitHubOverview {
  defaultBranch: string;
  pulls: PullRequestSummary[];
  commitPosts: CommitPost[];
}

export async function readGitHubOverview(harness: Harness): Promise<GitHubOverview> {
  const repository = await readApiRecord(harness, '');
  const pulls = await readApiPage(harness, PULL_REQUEST_PAGE);
  const commitComments = await readApiList(harness, 'comments');
  return {
    defaultBranch: String(repository.default_branch),
    pulls: pulls.map(toPullRequest),
    commitPosts: commitComments.flatMap(toCommitPost),
  };
}

export async function readTicketNews(
  harness: Harness,
  overview: GitHubOverview,
  { ticketNumber, seenAt }: { ticketNumber: number; seenAt: string }
): Promise<TicketNews> {
  const { developerAccount } = harness.settings;
  const view = { developerAccount, seenAt };
  const ticket = await readApiRecord(harness, `issues/${ticketNumber}`);
  const ticketPosts = await readComments(harness, `issues/${ticketNumber}/comments`, seenAt);
  const pullRequest = choosePullRequest(overview.pulls, ticketNumber, developerAccount);
  const pullPosts =
    pullRequest === undefined ? [] : await readPullPosts(harness, pullRequest, seenAt);
  const commitPosts = await readBranchCommitPosts(harness, overview, {
    ticketNumber,
    pullRequest,
    view,
  });
  return {
    isTicketClosed: ticket.state === 'closed',
    pullRequest,
    posts: [...ticketPosts, ...pullPosts, ...commitPosts],
  };
}

async function readPullPosts(
  harness: Harness,
  { number }: PullRequestSummary,
  seenAt: string
): Promise<GitHubPost[]> {
  const conversation = await readComments(harness, `issues/${number}/comments`, seenAt);
  const lineComments = await readComments(harness, `pulls/${number}/comments`, seenAt);
  const reviews = await readApiList(harness, `pulls/${number}/reviews`);
  const reviewPosts = reviews.flatMap(review => toPost(review, 'submitted_at'));
  return [...conversation, ...lineComments, ...reviewPosts];
}

async function readBranchCommitPosts(
  harness: Harness,
  overview: GitHubOverview,
  {
    ticketNumber,
    pullRequest,
    view,
  }: { ticketNumber: number; pullRequest: PullRequestSummary | undefined; view: NewsView }
): Promise<GitHubPost[]> {
  const candidates = chooseNewPosts(overview.commitPosts, view);

  if (candidates.length === 0) {
    return [];
  }

  const branch = pullRequest?.branch ?? (await findTicketBranch(harness, ticketNumber));

  if (branch === undefined) {
    return [];
  }

  const comparison = await readApiRecord(harness, `compare/${overview.defaultBranch}...${branch}`);
  const commits = Array.isArray(comparison.commits) ? (comparison.commits as ApiRecord[]) : [];
  const branchCommits = new Set(commits.map(commit => String(commit.sha)));
  return candidates.filter(post => branchCommits.has(post.commitId));
}

async function findTicketBranch(
  harness: Harness,
  ticketNumber: number
): Promise<string | undefined> {
  const branches = await readApiList(harness, 'branches');
  const names = branches.map(branch => String(branch.name));
  return names.find(name => name.startsWith(`${ticketNumber}-`));
}

async function readComments(harness: Harness, path: string, seenAt: string): Promise<GitHubPost[]> {
  const comments = await readApiList(harness, `${path}?since=${seenAt}`);
  return comments.flatMap(comment => toPost(comment, 'created_at'));
}

async function readApiRecord(harness: Harness, path: string): Promise<ApiRecord> {
  const parsed = await runApi(harness, [toEndpoint(path)]);

  if (!isRecord(parsed)) {
    throw new HarnessError(`${UNREADABLE}: ${path || 'the repository'} is not a JSON object`);
  }

  return parsed;
}

async function readApiPage(harness: Harness, path: string): Promise<ApiRecord[]> {
  const parsed = await runApi(harness, [toEndpoint(path)]);
  return toRecords(parsed, path);
}

async function readApiList(harness: Harness, path: string): Promise<ApiRecord[]> {
  const parsed = await runApi(harness, [toEndpoint(path), '--paginate', '--slurp']);
  const pages = Array.isArray(parsed) ? (parsed as unknown[]) : undefined;

  if (pages === undefined) {
    throw new HarnessError(`${UNREADABLE}: ${path} is not a JSON list`);
  }

  return pages.flatMap(page => toRecords(page, path));
}

async function runApi(harness: Harness, apiArgs: string[]): Promise<unknown> {
  const output = await runOutsideProgram(harness.gh, ['api', ...apiArgs], harness.repositoryFolder);

  try {
    const parsed: unknown = JSON.parse(output);
    return parsed;
  } catch {
    throw new HarnessError(`${UNREADABLE}: gh api ${apiArgs[0]} did not print JSON`);
  }
}

function toEndpoint(path: string): string {
  return path === '' ? REPOSITORY_PATH : `${REPOSITORY_PATH}/${path}`;
}

function toRecords(parsed: unknown, path: string): ApiRecord[] {
  if (!Array.isArray(parsed)) {
    throw new HarnessError(`${UNREADABLE}: ${path} is not a JSON list`);
  }

  return (parsed as unknown[]).filter(isRecord);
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
  return posts.map(post => ({ ...post, commitId: String(record.commit_id) }));
}

function readLogin(record: ApiRecord): string {
  const user = isRecord(record.user) ? record.user : {};
  return typeof user.login === 'string' ? user.login : '';
}

function isRecord(value: unknown): value is ApiRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
