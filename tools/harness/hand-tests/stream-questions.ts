import { basename } from 'node:path';

import {
  readConversation,
  type ChatMessage,
  type Conversation,
  type SentPicture,
  type WorkNote,
} from '../claude-conversation';
import type { PageHarness } from '../harness.domain';
import { listHeldTickets, withProgressStore } from '../progress-store';
import { listStreamSessions } from '../session-store';
import type { ClaudeSession } from '../stream-session.domain';
import type { AnswerState, QuestionInList, QuestionPicture, StreamReply } from './hand-test.domain';
import { hasAnswer, readResultNotes } from './hand-test-message.domain';
import { hasQuestion, isOnlyTestRequest, isTakingQuestionBack } from './question-text.domain';
import { findReadUntil } from './read-replies';
import { readStreamAnswer, type StreamAnswer } from './stream-answers';

const NOTHING: StreamWords = {
  answer: undefined,
  workNotes: [],
  replies: [],
  question: undefined,
  pictures: [],
};

type StreamWords = Pick<
  QuestionInList,
  'answer' | 'workNotes' | 'replies' | 'question' | 'pictures'
>;

interface AskedTicket {
  ticketNumber: number;
  session: ClaudeSession | undefined;
  isFinished: boolean;
  submittedAt: string | undefined;
}

export async function readStreamWords(
  harness: PageHarness,
  { ticketNumber, session, isFinished, submittedAt = '' }: AskedTicket
): Promise<StreamWords> {
  const { answer, readUntil } = withProgressStore(harness.databasePath, database => ({
    answer: readStreamAnswer(database, ticketNumber),
    readUntil: findReadUntil(database, ticketNumber),
  }));

  if (session === undefined) {
    return NOTHING;
  }

  const conversation = await readConversation(harness, session.sessionId);

  if (answer !== undefined && isAnswerUnread(answer, conversation)) {
    return { ...NOTHING, answer: { text: answer.text, state: chooseUnreadState(answer, session) } };
  }

  const newWords = keepNewWords(conversation, submittedAt);
  const messages = newWords.messages.filter(({ isChecked }) => isChecked || !session.isWorking);
  const sentText = readSentText(answer, newWords);
  const isWaiting = sentText !== undefined && messages.length === 0;
  const state = chooseReadState(session, isWaiting);
  const areRepliesWanted = !isFinished || sentText !== undefined;
  return {
    answer: sentText === undefined ? undefined : { text: sentText, state },
    workNotes: isWaiting ? chooseWorkNotes(newWords.workNotes) : [],
    ...splitMessages(messages, readUntil, areRepliesWanted),
    pictures: listPictures(ticketNumber, conversation),
  };
}

export async function findSentPicture(
  harness: PageHarness,
  ticketNumber: number,
  pictureId: string
): Promise<SentPicture | undefined> {
  const sessionId = withProgressStore(harness.databasePath, database => {
    const held = listHeldTickets(database).find(ticket => ticket.ticketNumber === ticketNumber);
    return listStreamSessions(database).find(({ stream }) => stream === held?.stream)?.sessionId;
  });
  const conversation =
    typeof sessionId === 'string' ? await readConversation(harness, sessionId) : undefined;
  return conversation?.pictures.find(({ id }) => id === pictureId);
}

function isAnswerUnread(answer: StreamAnswer, { prompt }: Conversation): boolean {
  return !answer.isDelivered || prompt === undefined || prompt.writtenAt < answer.answeredAt;
}

function chooseUnreadState(
  { isDelivered }: StreamAnswer,
  { isWorking, hasBackgroundWork }: ClaudeSession
): AnswerState {
  if (isDelivered) {
    return isWorking ? 'working' : 'delivered';
  }

  return isWorking || hasBackgroundWork ? 'undeliveredWhileBusy' : 'undelivered';
}

function chooseReadState({ isWorking }: ClaudeSession, isWaiting: boolean): AnswerState {
  if (isWaiting) {
    return isWorking ? 'working' : 'delivered';
  }

  return isWorking ? 'repliedWhileWorking' : 'replied';
}

function keepNewWords(conversation: Conversation, submittedAt: string): Conversation {
  const { prompt, messages, workNotes } = conversation;
  return {
    ...conversation,
    prompt: prompt !== undefined && prompt.writtenAt > submittedAt ? prompt : undefined,
    messages: messages.filter(({ writtenAt }) => writtenAt > submittedAt),
    workNotes: workNotes.filter(({ writtenAt }) => writtenAt > submittedAt),
  };
}

function readSentText(
  answer: StreamAnswer | undefined,
  { prompt }: Conversation
): string | undefined {
  if (prompt === undefined) {
    return undefined;
  }

  return answer !== undefined && hasAnswer(prompt.text, answer.text)
    ? answer.text
    : readResultNotes(prompt.text);
}

function splitMessages(
  messages: ChatMessage[],
  readUntil: string,
  areRepliesWanted: boolean
): Pick<QuestionInList, 'replies' | 'question'> {
  const question = findOpenQuestion(messages);
  const replies = messages.filter(
    message =>
      message !== question && message.writtenAt > readUntil && !isOnlyTestRequest(message.text)
  );
  return {
    replies: areRepliesWanted ? replies.map(toReply) : [],
    question: question && { ...toReply(question), isRead: question.writtenAt <= readUntil },
  };
}

function findOpenQuestion(messages: ChatMessage[]): ChatMessage | undefined {
  const newest = messages
    .filter(({ text }) => hasQuestion(text) || isTakingQuestionBack(text))
    .at(-1);
  return newest !== undefined && hasQuestion(newest.text) ? newest : undefined;
}

function chooseWorkNotes(notes: WorkNote[]): string[] {
  const texts = notes.map(({ text }) => text);
  return texts.length <= 2 ? texts : [...texts.slice(0, 1), ...texts.slice(-1)];
}

function toReply({ id, text, writtenAt }: ChatMessage): StreamReply {
  return { id, text, writtenAt };
}

function listPictures(ticketNumber: number, { pictures }: Conversation): QuestionPicture[] {
  return pictures.map(picture => ({
    address: `/questions/${ticketNumber}/pictures/${picture.id}`,
    caption: picture.caption,
    name: basename(picture.path),
  }));
}
