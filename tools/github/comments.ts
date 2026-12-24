import { FULL_PAGE, type GitHub } from './github-client';
import type { Comment } from './github.domain';
import { explainMissing, GitHubError } from './github.error';
import { markOwnPost } from './own-post.domain';

interface CommentAnswer {
  id: number | bigint;
  user: { login: string } | null;
  created_at: string;
  html_url: string;
  body?: string | null;
}

export async function listComments(github: GitHub, number: number): Promise<Comment[]> {
  const { octokit, settings } = github;
  const comments = await explainMissing(
    `ticket or pull request #${number}`,
    octokit.paginate(octokit.rest.issues.listComments, {
      ...settings.repository,
      ...FULL_PAGE,
      issue_number: number,
    })
  );
  return comments.map(toComment);
}

export async function addComment(
  { octokit, settings }: GitHub,
  number: number,
  text: string
): Promise<Comment> {
  const { data } = await explainMissing(
    `ticket or pull request #${number}`,
    octokit.rest.issues.createComment({
      ...settings.repository,
      issue_number: number,
      body: markOwnPost(text),
    })
  );
  return toComment(data);
}

export async function addCommitComment(
  { octokit, settings }: GitHub,
  commit: string,
  text: string
): Promise<Comment> {
  const { data } = await explainMissing(
    `commit ${commit}`,
    octokit.rest.repos.createCommitComment({
      ...settings.repository,
      commit_sha: commit,
      body: markOwnPost(text),
    })
  );
  return toComment(data);
}

export async function editComment(
  { octokit, settings }: GitHub,
  commentId: number,
  text: string
): Promise<Comment> {
  const comment = { ...settings.repository, comment_id: commentId };
  const { data: before } = await explainMissing(
    `comment ${commentId}`,
    octokit.rest.issues.getComment(comment)
  );

  if (before.user?.login !== settings.developerAccount) {
    throw new GitHubError(`Comment ${commentId} belongs to another account, so it stays as it is`);
  }

  const { data } = await octokit.rest.issues.updateComment({ ...comment, body: markOwnPost(text) });
  return toComment(data);
}

function toComment(comment: CommentAnswer): Comment {
  return {
    id: Number(comment.id),
    author: comment.user?.login ?? '',
    postedAt: comment.created_at,
    url: comment.html_url,
    body: comment.body ?? '',
  };
}
