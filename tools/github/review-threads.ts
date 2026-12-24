import { askGraphql, type GitHub } from './github-client';
import type { Comment } from './github.domain';
import { explainMissing, GitHubError } from './github.error';
import { markOwnPost } from './own-post.domain';

const LIST_THREADS = `
  query($owner: String!, $repo: String!, $number: Int!, $cursor: String) {
    repository(owner: $owner, name: $repo) {
      pullRequest(number: $number) {
        reviewThreads(first: 50, after: $cursor) {
          pageInfo { hasNextPage endCursor }
          nodes {
            id isResolved path line
            comments(first: 100) {
              nodes { databaseId author { login } createdAt url body }
            }
          }
        }
      }
    }
  }
`;
const RESOLVE_THREAD = `
  mutation($thread: ID!) {
    resolveReviewThread(input: { threadId: $thread }) { clientMutationId }
  }
`;
const UNRESOLVE_THREAD = `
  mutation($thread: ID!) {
    unresolveReviewThread(input: { threadId: $thread }) { clientMutationId }
  }
`;

export interface ReviewThread {
  id: string;
  isResolved: boolean;
  path: string;
  line: number | null;
  comments: Comment[];
}

interface ThreadNode {
  id: string;
  isResolved: boolean;
  path: string;
  line: number | null;
  comments: {
    nodes: {
      databaseId: number;
      author: { login: string } | null;
      createdAt: string;
      url: string;
      body: string;
    }[];
  };
}

interface ThreadsAnswer {
  repository: {
    pullRequest: {
      reviewThreads: {
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
        nodes: ThreadNode[];
      };
    };
  };
}

export async function listReviewThreads(github: GitHub, number: number): Promise<ReviewThread[]> {
  const threads: ReviewThread[] = [];
  let cursor: string | null = null;

  do {
    const variables = { ...github.settings.repository, number, cursor };
    const answer: ThreadsAnswer = await askGraphql(github, LIST_THREADS, variables);
    const { pageInfo, nodes } = answer.repository.pullRequest.reviewThreads;
    threads.push(...nodes.map(toThread));
    cursor = pageInfo.hasNextPage ? pageInfo.endCursor : null;
  } while (cursor !== null);

  return threads;
}

export async function setThreadsResolved(
  github: GitHub,
  { number, commentIds, isResolved }: { number: number; commentIds: number[]; isResolved: boolean }
): Promise<void> {
  const threads = await listReviewThreads(github, number);
  const wanted = commentIds.map(commentId => {
    const thread = threads.find(({ comments }) => comments.some(({ id }) => id === commentId));

    if (thread === undefined) {
      throw new GitHubError(`Pull request #${number} has no line comment ${commentId}`);
    }

    return thread.id;
  });
  const mutation = isResolved ? RESOLVE_THREAD : UNRESOLVE_THREAD;

  for (const thread of new Set(wanted)) {
    await askGraphql(github, mutation, { thread });
  }
}

export async function replyToLineComment(
  { octokit, settings }: GitHub,
  { number, commentId, text }: { number: number; commentId: number; text: string }
): Promise<string> {
  const { repository } = settings;
  const { data: comment } = await explainMissing(
    `line comment ${commentId}`,
    octokit.rest.pulls.getReviewComment({ ...repository, comment_id: commentId })
  );
  const { data } = await octokit.rest.pulls.createReplyForReviewComment({
    ...repository,
    pull_number: number,
    comment_id: comment.in_reply_to_id ?? commentId,
    body: markOwnPost(text),
  });
  return data.html_url;
}

function toThread({ comments, ...thread }: ThreadNode): ReviewThread {
  return {
    ...thread,
    comments: comments.nodes.map(comment => ({
      id: comment.databaseId,
      author: comment.author?.login ?? '',
      postedAt: comment.createdAt,
      url: comment.url,
      body: comment.body,
    })),
  };
}
