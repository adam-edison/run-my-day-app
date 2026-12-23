const POST_LINK =
  /^https:\/\/github\.com\/[^/]+\/[^/]+\/(?:(?:issues|pull)\/(?<number>\d+)|commit\/(?<commit>[0-9a-f]+))(?:#(?<post>.+))?$/;
const LINE_COMMENT = /^discussion_r(?<id>\d+)$/;

export type ReplyTarget =
  | { kind: 'conversation'; number: number }
  | { kind: 'thread'; number: number; commentId: number }
  | { kind: 'commit'; commit: string };

export function readReplyTarget(link: string): ReplyTarget | undefined {
  const groups = POST_LINK.exec(link)?.groups;

  if (groups === undefined) {
    return undefined;
  }

  if (groups.commit !== undefined) {
    return { kind: 'commit', commit: groups.commit };
  }

  const number = Number(groups.number);
  const commentId = LINE_COMMENT.exec(groups.post ?? '')?.groups?.id;
  return commentId === undefined
    ? { kind: 'conversation', number }
    : { kind: 'thread', number, commentId: Number(commentId) };
}
