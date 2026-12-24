import { join } from 'node:path';

import { addComment, addCommitComment } from '../github/comments';
import { replyToLineComment } from '../github/review-threads';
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

  const url = await postReply(harness, target, trimmedText);
  return `Replied: ${url}`;
}

async function postReply({ github }: Harness, target: ReplyTarget, text: string): Promise<string> {
  if (target.kind === 'conversation') {
    const comment = await addComment(github, target.number, text);
    return comment.url;
  }

  if (target.kind === 'thread') {
    return replyToLineComment(github, { ...target, text });
  }

  const comment = await addCommitComment(github, target.commit, text);
  return comment.url;
}
