const OWN_POST_MARKER = '<!-- run-my-day-harness -->';
const CLOSED_NOTE = 'closed without a merge';

export interface GitHubPost {
  author: string;
  body: string;
  postedAt: string;
  url: string;
  note?: string;
}

export interface CommitPost extends GitHubPost {
  commitId: string;
}

export interface PullRequestSummary {
  number: number;
  author: string;
  branch: string;
  isOpen: boolean;
  isMerged: boolean;
  closedAt: string | null;
  url: string;
}

export interface TicketActivity {
  isTicketClosed: boolean;
  pullRequest: PullRequestSummary | undefined;
  posts: GitHubPost[];
}

export interface PostView {
  developerAccount: string;
  heldAt: string;
  seenAt: string;
}

export type TicketOutcome =
  | { kind: 'free'; reason: string }
  | { kind: 'posts'; links: string[]; newestAt: string }
  | { kind: 'quiet' };

export function choosePullRequest(
  pulls: PullRequestSummary[],
  ticketNumber: number,
  { developerAccount, heldAt }: Pick<PostView, 'developerAccount' | 'heldAt'>
): PullRequestSummary | undefined {
  const branchStart = `${ticketNumber}-`;
  const heldTime = Date.parse(heldAt);
  const ticketPulls = pulls.filter(
    pull =>
      pull.author === developerAccount &&
      pull.branch.startsWith(branchStart) &&
      (pull.closedAt === null || Date.parse(pull.closedAt) > heldTime)
  );
  return (
    ticketPulls.find(pull => pull.isOpen) ??
    ticketPulls.find(pull => pull.isMerged) ??
    ticketPulls[0]
  );
}

export function chooseNewPosts<Post extends GitHubPost>(posts: Post[], view: PostView): Post[] {
  const seenTime = Date.parse(view.seenAt);
  return posts.filter(
    post =>
      post.author === view.developerAccount &&
      !post.body.includes(OWN_POST_MARKER) &&
      Date.parse(post.postedAt) > seenTime
  );
}

export function readTicketOutcome(activity: TicketActivity, view: PostView): TicketOutcome {
  const { pullRequest } = activity;

  if (pullRequest?.isMerged === true) {
    return { kind: 'free', reason: `its pull request #${pullRequest.number} merged` };
  }

  if (activity.isTicketClosed) {
    return { kind: 'free', reason: 'its ticket is closed' };
  }

  const closedPosts = describeClosedPullRequest(pullRequest, view.developerAccount);
  const newPosts = chooseNewPosts([...activity.posts, ...closedPosts], view);

  if (newPosts.length === 0) {
    return { kind: 'quiet' };
  }

  const sortedPosts = newPosts.sort(
    (first, second) => Date.parse(first.postedAt) - Date.parse(second.postedAt)
  );
  const links = [...new Set(sortedPosts.map(describeLink))];
  const newestAt = sortedPosts.at(-1)?.postedAt ?? view.seenAt;
  return { kind: 'posts', links, newestAt };
}

export function writePostsMessage(links: string[]): string {
  const lines = links.map(link => `- ${link}`);
  return ['New on GitHub from the developer:', ...lines, 'Read each one and handle it.'].join('\n');
}

function describeLink({ url, note }: GitHubPost): string {
  return note === undefined ? url : `${url} (${note})`;
}

function describeClosedPullRequest(
  pullRequest: PullRequestSummary | undefined,
  developerAccount: string
): GitHubPost[] {
  if (pullRequest === undefined || pullRequest.isOpen || pullRequest.closedAt === null) {
    return [];
  }

  const { closedAt, url } = pullRequest;
  return [{ author: developerAccount, body: '', postedAt: closedAt, url, note: CLOSED_NOTE }];
}
