import type { ChatMessage } from '../claude-conversation';
import type { QuestionInList, StreamReply } from './hand-test.domain';
import {
  hasQuestion,
  isOnlyTestRequest,
  isRepeatedIn,
  isTakingQuestionBack,
  isTellingToWait,
} from './question-text.domain';

type MessageGroups = Pick<QuestionInList, 'replies' | 'question' | 'otherMessages'>;

interface GroupChoices {
  readUntil: string;
  hasSentText: boolean;
}

export function groupMessages(
  messages: ChatMessage[],
  { readUntil, hasSentText }: GroupChoices
): MessageGroups {
  const question = findOpenQuestion(messages);
  const firstReply = hasSentText ? messages[0] : undefined;
  const unread = messages.filter(
    message =>
      message !== question && message.writtenAt > readUntil && !isOnlyTestRequest(message.text)
  );
  const progress = unread.filter(message => message !== firstReply && isProgress(message));
  const replaced = unread.filter(
    message => question !== undefined && isReplacedBy(question, message, hasSentText)
  );
  const others = unread.filter(message => progress.includes(message) || replaced.includes(message));
  return {
    replies: unread.filter(message => !others.includes(message)).map(toReply),
    question: question && { ...toReply(question), isRead: question.writtenAt <= readUntil },
    otherMessages: others.map(toReply),
  };
}

function findOpenQuestion(messages: ChatMessage[]): ChatMessage | undefined {
  const newest = messages
    .filter(({ text }) => hasQuestion(text) || isTakingQuestionBack(text))
    .at(-1);
  return newest !== undefined && hasQuestion(newest.text) ? newest : undefined;
}

function isReplacedBy(question: ChatMessage, message: ChatMessage, hasSentText: boolean): boolean {
  const isEarlier = message.writtenAt < question.writtenAt;
  return isEarlier && (!hasSentText || isRepeatedIn(message.text, question.text));
}

function isProgress({ text, isAfterNotice }: ChatMessage): boolean {
  return isAfterNotice || isTellingToWait(text);
}

function toReply({ id, text, writtenAt }: ChatMessage): StreamReply {
  return { id, text, writtenAt };
}
