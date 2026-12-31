import { basename } from 'node:path';

import {
  readConversation,
  type ChatMessage,
  type Conversation,
  type SentPicture,
} from '../claude-conversation';
import type { PageHarness } from '../harness.domain';
import { listHeldTickets, withProgressStore } from '../progress-store';
import { listStreamSessions } from '../session-store';
import type { ClaudeSession } from '../stream-session.domain';
import type { AnswerState, QuestionInList, StreamQuestion } from './hand-test.domain';
import { writeAnswerMessage } from './hand-test-message.domain';
import { hasQuestion } from './merge-question.domain';
import { readStreamAnswer, type StreamAnswer } from './stream-answers';

const NOTHING: StreamWords = { question: undefined, answer: undefined };

type StreamWords = Pick<QuestionInList, 'question' | 'answer'>;

interface WaitingTicket {
  ticketNumber: number;
  session: ClaudeSession | undefined;
  hasMessages: boolean;
  mayOnlyReport: boolean;
  submittedAt: string | undefined;
}

export async function readStreamWords(
  harness: PageHarness,
  ticket: WaitingTicket
): Promise<StreamWords> {
  const { ticketNumber, session } = ticket;
  const answer = withProgressStore(harness.databasePath, database =>
    readStreamAnswer(database, ticketNumber)
  );

  if (session === undefined) {
    return NOTHING;
  }

  const conversation = await readConversation(harness, session.sessionId);
  const question = isAnswerUnread(answer, conversation)
    ? undefined
    : findOpenQuestion(ticket, conversation);

  if (question !== undefined) {
    return { question, answer: undefined };
  }

  const state = answer && chooseAnswerState(answer, session, conversation);

  if (answer !== undefined && state !== undefined) {
    return { question: undefined, answer: { text: answer.text, state } };
  }

  return session.isWorking || hasMessageOnItsWay(ticket, conversation)
    ? NOTHING
    : { question: chooseReport(ticket, conversation), answer: undefined };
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

function isAnswerUnread(answer: StreamAnswer | undefined, { prompt }: Conversation): boolean {
  return (
    answer !== undefined &&
    (!answer.isDelivered || prompt === undefined || prompt.writtenAt < answer.answeredAt)
  );
}

function findOpenQuestion(
  ticket: WaitingTicket,
  conversation: Conversation
): StreamQuestion | undefined {
  const newest = conversation.messages.filter(message => isOpenQuestion(ticket, message)).at(-1);
  return newest && toQuestion(ticket, conversation, newest);
}

function isOpenQuestion(
  { session, submittedAt = '' }: WaitingTicket,
  { text, writtenAt, isChecked }: ChatMessage
): boolean {
  const isFinal = isChecked || session?.isWorking !== true;
  return isFinal && hasQuestion(text) && writtenAt > submittedAt;
}

function hasMessageOnItsWay(
  { session, hasMessages, submittedAt = '' }: WaitingTicket,
  { messages }: Conversation
): boolean {
  const isWaitingLong = session?.isWorking === true || session?.hasBackgroundWork === true;
  const isAnsweredByResults = (messages.at(-1)?.writtenAt ?? '') < submittedAt;
  return hasMessages && (!isWaitingLong || isAnsweredByResults);
}

function chooseAnswerState(
  answer: StreamAnswer,
  { isWorking, hasBackgroundWork }: ClaudeSession,
  conversation: Conversation
): AnswerState | undefined {
  if (!answer.isDelivered) {
    return isWorking || hasBackgroundWork ? 'undeliveredWhileBusy' : 'undelivered';
  }

  if (!isUnanswered(answer, conversation, isWorking)) {
    return undefined;
  }

  return isWorking ? 'working' : 'delivered';
}

function isUnanswered(
  answer: StreamAnswer,
  conversation: Conversation,
  isWorking: boolean
): boolean {
  const { prompt, messages } = conversation;
  const isNewestPrompt = prompt?.text.includes(writeAnswerMessage(answer)) === true;
  return (
    isAnswerUnread(answer, conversation) || (isNewestPrompt && (isWorking || messages.length === 0))
  );
}

function chooseReport(
  ticket: WaitingTicket,
  conversation: Conversation
): StreamQuestion | undefined {
  const newest = conversation.messages.at(-1);
  return newest === undefined || ticket.mayOnlyReport
    ? undefined
    : toQuestion(ticket, conversation, newest);
}

function toQuestion(
  { ticketNumber }: WaitingTicket,
  { messages, pictures }: Conversation,
  { id, text, writtenAt }: ChatMessage
): StreamQuestion {
  return {
    id,
    text,
    writtenAt,
    others: messages.filter(message => message.id !== id).map(message => message.text),
    pictures: pictures.map(picture => ({
      address: `/questions/${ticketNumber}/pictures/${picture.id}`,
      caption: picture.caption,
      name: basename(picture.path),
    })),
  };
}
