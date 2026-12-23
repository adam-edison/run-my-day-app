import { join } from 'node:path';

import { postApiBody, readApiRecord } from './github-api';
import { markOwnPost } from './github-posts.domain';
import { readReplyTarget, type ReplyTarget } from './github-reply.domain';
import type { Harness } from './harness.domain';
import { HarnessError } from './harness.error';

const REPLY_SCRIPT = 'tools/harness/run-harness-reply.script.ts';

export interface Reply {
  link: string | undefined;
  text: string;
}

export function writeReplyCommand(harness: Harness): string {
  return `${harness.check.path} ${join(harness.repositoryFolder, REPLY_SCRIPT)}`;
}

export async function replyOnGitHub(harness: Harness, { link = '', text }: Reply): Promise<string> {
  const target = readReplyTarget(link);

  if (target === undefined) {
    throw new HarnessError('Give the link of the GitHub post to reply to');
  }

  const trimmedText = text.trim();

  if (trimmedText === '') {
    throw new HarnessError('Give the text of the reply on standard input');
  }

  const path = await findReplyPath(harness, target);
  const posted = await postApiBody(harness, path, markOwnPost(trimmedText));
  return `Replied: ${String(posted.html_url)}`;
}

async function findReplyPath(harness: Harness, target: ReplyTarget): Promise<string> {
  if (target.kind === 'commit') {
    return `commits/${target.commit}/comments`;
  }

  if (target.kind === 'conversation') {
    return `issues/${target.number}/comments`;
  }

  const comment = await readApiRecord(harness, `pulls/comments/${target.commentId}`);
  const threadId = Number(comment.in_reply_to_id ?? target.commentId);
  return `pulls/${target.number}/comments/${threadId}/replies`;
}
