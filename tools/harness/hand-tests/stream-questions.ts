import { readConversation, type Conversation, type SentPicture } from '../claude-conversation';
import type { PageHarness } from '../harness.domain';
import { listHeldTickets, withProgressStore } from '../progress-store';
import { listStreamSessions } from '../session-store';
import type { ClaudeSession } from '../stream-session.domain';
import type { AnswerState, QuestionInList, StreamQuestion } from './hand-test.domain';
import { writeAnswerMessage } from './hand-test-message.domain';
import { readStreamAnswer, type StreamAnswer } from './stream-answers';

const ASKS_SOMETHING = /\?(?=[\s"')*]|$)/;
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
  const isAsking = isAskingWhileWorking(session, conversation);
  const isWorking = session.isWorking && !isAsking;
  const isBusy = session.isWorking || session.hasBackgroundWork;
  const state = answer && chooseAnswerState(answer, { isWorking, isBusy }, conversation);

  if (answer !== undefined && state !== undefined) {
    return { question: undefined, answer: { text: answer.text, state } };
  }

  return isWorking || hasMessageOnItsWay(ticket, conversation)
    ? NOTHING
    : { question: chooseQuestion(ticket, conversation), answer: undefined };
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

function isAskingWhileWorking(
  { startedAt }: ClaudeSession,
  { messages, hasEndedTurn }: Conversation
): boolean {
  const newest = messages.at(-1);
  return (
    hasEndedTurn &&
    newest !== undefined &&
    Date.parse(newest.writtenAt) > startedAt &&
    ASKS_SOMETHING.test(newest.text)
  );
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
  { isWorking, isBusy }: { isWorking: boolean; isBusy: boolean },
  conversation: Conversation
): AnswerState | undefined {
  if (!answer.isDelivered) {
    return isBusy ? 'undeliveredWhileBusy' : 'undelivered';
  }

  if (!isUnanswered(answer, conversation, isWorking)) {
    return undefined;
  }

  return isWorking ? 'working' : 'delivered';
}

function isUnanswered(
  answer: StreamAnswer,
  { prompt, messages }: Conversation,
  isWorking: boolean
): boolean {
  const isUnread = prompt === undefined || prompt.writtenAt < answer.answeredAt;
  return (
    isUnread ||
    (prompt.text.includes(writeAnswerMessage(answer)) && (isWorking || messages.length === 0))
  );
}

function chooseQuestion(
  { ticketNumber, mayOnlyReport }: WaitingTicket,
  { messages, pictures }: Conversation
): StreamQuestion | undefined {
  const newest = messages.at(-1);

  if (newest === undefined || (mayOnlyReport && !ASKS_SOMETHING.test(newest.text))) {
    return undefined;
  }

  return {
    ...newest,
    earlier: messages.slice(0, -1).map(({ text }) => text),
    pictures: pictures.map(({ id, caption }) => ({
      address: `/questions/${ticketNumber}/pictures/${id}`,
      caption,
    })),
  };
}
