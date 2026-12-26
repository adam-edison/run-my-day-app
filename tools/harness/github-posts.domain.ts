import { isOwnPost, removeOwnPostMarker } from '../github/own-post.domain';

const CLOSED_TEXT = 'I closed this pull request without a merge.';

export const TICKET_CLOSED_REASON = 'its ticket is closed';

export interface GitHubPost {
  author: string;
  body: string;
  postedAt: string;
  url: string;
  place?: string | undefined;
  earlierInThread?: GitHubPost[];
}

export interface LineComment extends GitHubPost {
  id: number;
  threadId: number;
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
  { kind: 'posts'; posts: GitHubPost[]; newestAt: string } | { kind: 'quiet' };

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
      !isOwnPost(post.body) &&
      Date.parse(post.postedAt) > seenTime
  );
}

export function findFinishReason({
  isTicketClosed,
  pullRequest,
}: Omit<TicketActivity, 'posts'>): string | undefined {
  if (pullRequest?.isMerged === true) {
    return `its pull request #${pullRequest.number} merged`;
  }

  return isTicketClosed ? TICKET_CLOSED_REASON : undefined;
}

export function readTicketOutcome(activity: TicketActivity, view: PostView): TicketOutcome {
  const closedPosts = describeClosedPullRequest(activity.pullRequest, view.developerAccount);
  const newPosts = chooseNewPosts([...activity.posts, ...closedPosts], view);

  if (newPosts.length === 0) {
    return { kind: 'quiet' };
  }

  const sortedPosts = newPosts.sort(
    (first, second) => Date.parse(first.postedAt) - Date.parse(second.postedAt)
  );
  const newestAt = sortedPosts.at(-1)?.postedAt ?? view.seenAt;
  return { kind: 'posts', posts: sortedPosts, newestAt };
}

export function addThreads(comments: LineComment[], developerAccount: string): GitHubPost[] {
  return comments.map(comment => ({
    ...comment,
    earlierInThread: comments.filter(
      other =>
        other.threadId === comment.threadId &&
        other.author === developerAccount &&
        Date.parse(other.postedAt) < Date.parse(comment.postedAt)
    ),
  }));
}

export function writePostsMessage(posts: GitHubPost[], replyCommand: string): string {
  const sections = posts.map((post, index) => `${index + 1}. ${describePost(post)}`);
  return [
    'New on GitHub from the developer:',
    ...sections,
    `Handle each one. To reply, put the link and your text in this command:\n${replyCommand} <link> <<'REPLY'\n<text>\nREPLY`,
  ].join('\n\n');
}

function describePost({ url, place, body, earlierInThread = [] }: GitHubPost): string {
  const placeLines = place === undefined ? [] : [`On ${place}`];
  const earlierLines = earlierInThread.map(describeEarlierPost);
  return [url, ...placeLines, ...earlierLines, `The developer wrote:\n${tidyText(body)}`].join(
    '\n'
  );
}

function describeEarlierPost({ body }: GitHubPost): string {
  const writer = isOwnPost(body) ? 'you' : 'the developer';
  return `Earlier in this thread, ${writer} wrote:\n${tidyText(body)}`;
}

function tidyText(body: string): string {
  return removeOwnPostMarker(body).replaceAll('\r\n', '\n');
}

function describeClosedPullRequest(
  pullRequest: PullRequestSummary | undefined,
  developerAccount: string
): GitHubPost[] {
  if (pullRequest === undefined || pullRequest.isOpen || pullRequest.isMerged) {
    return [];
  }

  const { closedAt, url } = pullRequest;

  if (closedAt === null) {
    return [];
  }

  return [{ author: developerAccount, body: CLOSED_TEXT, postedAt: closedAt, url }];
}
