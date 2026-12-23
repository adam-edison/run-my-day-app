import {
  chooseNewPosts,
  choosePullRequest,
  type CommitPost,
  type GitHubPost,
  type PostView,
  type PullRequestSummary,
  type TicketActivity,
} from './github-posts.domain';
import type { Harness } from './harness.domain';
import { HarnessError } from './harness.error';
import { runOutsideProgram } from './outside-program';

const REPOSITORY_PATH = 'repos/{owner}/{repo}';
const OPEN_PULLS_PAGE = 'pulls?state=open&per_page=100';
const CLOSED_PULLS_PAGE = 'pulls?state=closed&sort=updated&direction=desc&per_page=100';
const COMMIT_COMMENTS = 'comments?per_page=100';
const UNREADABLE = 'Cannot read the posts on GitHub';

type ApiRecord = Record<string, unknown>;

export interface GitHubOverview {
  defaultBranch: string;
  pulls: PullRequestSummary[];
  commitPosts: CommitPost[];
}

export async function readGitHubOverview(harness: Harness): Promise<GitHubOverview> {
  const repository = await readApiRecord(harness, '');
  const openPulls = await readApiPage(harness, OPEN_PULLS_PAGE);
  const closedPulls = await readApiPage(harness, CLOSED_PULLS_PAGE);
  const commitComments = await readApiList(harness, COMMIT_COMMENTS);
  return {
    defaultBranch: String(repository.default_branch),
    pulls: [...openPulls, ...closedPulls].map(toPullRequest),
    commitPosts: commitComments.flatMap(toCommitPost),
  };
}

export async function readTicketActivity(
  harness: Harness,
  overview: GitHubOverview,
  { ticketNumber, view }: { ticketNumber: number; view: PostView }
): Promise<TicketActivity> {
  const { seenAt } = view;
  const ticket = await readApiRecord(harness, `issues/${ticketNumber}`);
  const ticketPosts = await readComments(harness, `issues/${ticketNumber}/comments`, seenAt);
  const pullRequest = choosePullRequest(overview.pulls, ticketNumber, view);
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
  const writtenReviews = reviewPosts.filter(review => review.body.trim() !== '');
  return [...conversation, ...lineComments, ...writtenReviews];
}

async function readBranchCommitPosts(
  harness: Harness,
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

  const branch = pullRequest?.branch ?? (await findTicketBranch(harness, ticketNumber));

  if (branch === undefined) {
    return [];
  }

  const branchCommits = await readBranchCommits(harness, `${overview.defaultBranch}...${branch}`);
  return candidates.filter(post => branchCommits.has(post.commitId));
}

async function readBranchCommits(harness: Harness, range: string): Promise<Set<string>> {
  let comparison: ApiRecord;

  try {
    comparison = await readApiRecord(harness, `compare/${range}`);
  } catch (error) {
    if (!(error instanceof HarnessError)) {
      throw error;
    }

    return new Set();
  }

  const commits = Array.isArray(comparison.commits) ? (comparison.commits as ApiRecord[]) : [];
  return new Set(commits.map(commit => String(commit.sha)));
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
