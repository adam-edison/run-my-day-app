const OWN_POST_MARKER = '<!-- run-my-day-harness -->';
const CLOSED_TEXT = 'I closed this pull request without a merge.';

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
  | { kind: 'free'; reason: string }
  | { kind: 'posts'; posts: GitHubPost[]; newestAt: string }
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

export function markOwnPost(text: string): string {
  return `${text}\n\n${OWN_POST_MARKER}`;
}

function describePost({ url, place, body, earlierInThread = [] }: GitHubPost): string {
  const placeLines = place === undefined ? [] : [`On ${place}`];
  const earlierLines = earlierInThread.map(describeEarlierPost);
  return [url, ...placeLines, ...earlierLines, `The developer wrote:\n${tidyText(body)}`].join(
    '\n'
  );
}

function describeEarlierPost({ body }: GitHubPost): string {
  const writer = body.includes(OWN_POST_MARKER) ? 'you' : 'the developer';
  return `Earlier in this thread, ${writer} wrote:\n${tidyText(body)}`;
}

function tidyText(body: string): string {
  return body.replaceAll(OWN_POST_MARKER, '').replaceAll('\r\n', '\n').trim();
}

function describeClosedPullRequest(
  pullRequest: PullRequestSummary | undefined,
  developerAccount: string
): GitHubPost[] {
  if (pullRequest === undefined || pullRequest.isOpen || pullRequest.closedAt === null) {
    return [];
  }

  const { closedAt, url } = pullRequest;
  return [{ author: developerAccount, body: CLOSED_TEXT, postedAt: closedAt, url }];
}
