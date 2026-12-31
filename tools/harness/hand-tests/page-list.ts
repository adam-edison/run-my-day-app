import { findChatAddress, listClaudeSessions } from '../claude-sessions';
import { readFinishedTicket } from '../finished-tickets';
import type { PageHarness } from '../harness.domain';
import { describeHarnessError } from '../harness.error';
import { listSavedPlaces } from '../place-store';
import { listHeldTickets, withProgressStore } from '../progress-store';
import type { ClaudeSession } from '../stream-session.domain';
import {
  isReadyToTest,
  type AnswerState,
  type PageList,
  type PullRequestInList,
  type QuestionInList,
  type TestInList,
} from './hand-test.domain';
import { listHandTests } from './hand-test-store';
import { listOpenPullRequests } from './open-pull-requests';
import { isMergeQuestion, isOnlyMergeRequest } from './question-text.domain';
import { findStream, readResultsState } from './results-progress';
import { readStreamWords } from './stream-questions';

const REPLIED_STATES: AnswerState[] = ['replied', 'repliedWhileWorking'];
const STREAM_PROBLEM = 'The harness could not read its work streams. This list can be old.';

interface AskingTicket {
  stream: number;
  ticketNumber: number;
  ticketTitle: string;
  isFinished: boolean;
}

export async function readPageList(harness: PageHarness): Promise<PageList> {
  const { handTests, held } = withProgressStore(harness.databasePath, database => ({
    handTests: listHandTests(database),
    held: listHeldTickets(database).flatMap(ticket => {
      const finished = readFinishedTicket(database, ticket.ticketNumber);
      const isFinished = finished !== undefined;
      return finished?.isSessionDone === true ? [] : [{ ...ticket, isFinished }];
    }),
  }));
  const isEmpty = handTests.length === 0 && held.length === 0;
  const listed = isEmpty ? [] : await readSessions(harness);
  const sessions = listed ?? [];
  const hasProblem = listed === undefined && held.length > 0;
  const tests = await Promise.all(
    handTests.map(async test => ({
      ...test,
      ...(await readResultsState(harness, test.ticketNumber, { test, sessions })),
    }))
  );
  const questions = await listQuestions(harness, held, { tests, sessions });
  const pullRequests = listPullRequests(harness, { tests, sessions, questions });
  const approved = pullRequests.map(({ ticketNumber }) => ticketNumber);
  const asked = questions
    .map(listed => (approved.includes(listed.ticketNumber) ? keepReplies(listed) : listed))
    .filter(hasNews);
  const listedAbove = [...pullRequests, ...asked].flatMap(({ test }) => test?.ticketNumber ?? []);
  return {
    pullRequests,
    questions: asked,
    tests: tests.filter(({ ticketNumber }) => !listedAbove.includes(ticketNumber)),
    streamProblem: hasProblem ? STREAM_PROBLEM : undefined,
  };
}

async function readSessions(harness: PageHarness): Promise<ClaudeSession[] | undefined> {
  try {
    return await listClaudeSessions(harness);
  } catch (error) {
    describeHarnessError(error);
    return undefined;
  }
}

function listPullRequests(
  harness: PageHarness,
  {
    tests,
    sessions,
    questions,
  }: { tests: TestInList[]; sessions: ClaudeSession[]; questions: QuestionInList[] }
): PullRequestInList[] {
  const openPulls = withProgressStore(harness.databasePath, listOpenPullRequests);
  const answered = questions.filter(isAnswerWaiting);
  const answeredNumbers = answered.map(({ ticketNumber }) => ticketNumber);
  const mergeNumbers = questions
    .filter(({ question }) => question !== undefined && isMergeQuestion(question.text))
    .map(({ ticketNumber }) => ticketNumber);
  return openPulls
    .filter(({ pull, wasSessionDone }) => {
      const { session, hasMessages } = findStream(harness, pull.ticketNumber, sessions);
      const isDone = session !== undefined && (session.isDone ?? wasSessionDone);
      const isFinished = isDone && !hasMessages && !answeredNumbers.includes(pull.ticketNumber);
      return isFinished || mergeNumbers.includes(pull.ticketNumber);
    })
    .map(({ pull }) => ({ ...pull, test: findTest(tests, pull.ticketNumber) }))
    .filter(({ test }) => test?.isWaiting !== true);
}

async function listQuestions(
  harness: PageHarness,
  held: AskingTicket[],
  { tests, sessions }: { tests: TestInList[]; sessions: ClaudeSession[] }
): Promise<QuestionInList[]> {
  const places = listSavedPlaces(harness).filter(({ isRunning }) => isRunning);
  const running = held.filter(({ stream }) => places.some(place => place.stream === stream));
  const listed = running.map(async ({ ticketNumber, ticketTitle, isFinished }) => {
    const test = findTest(tests, ticketNumber);
    const stream = findStream(harness, ticketNumber, sessions);
    const words = await readStreamWords(harness, {
      session: stream.session,
      ticketNumber,
      isFinished,
      submittedAt: test?.submission?.submittedAt,
    });
    const pid = stream.session?.pid;
    const chatAddress = pid === undefined ? undefined : await findChatAddress(harness, pid);
    const ownRow = test !== undefined && isReadyToTest(test);
    const listedTest = ownRow ? undefined : test;
    return { ticketNumber, title: ticketTitle, chatAddress, ...words, test: listedTest };
  });
  const questions = await Promise.all(listed);
  return questions
    .filter(hasNews)
    .sort(
      (first, second) =>
        readQuestionTime(first).localeCompare(readQuestionTime(second)) ||
        first.ticketNumber - second.ticketNumber
    );
}

function hasNews(listed: QuestionInList): boolean {
  return listed.question !== undefined || listed.replies.length > 0 || isAnswerWaiting(listed);
}

function isAnswerWaiting({ answer }: QuestionInList): boolean {
  return answer !== undefined && !REPLIED_STATES.includes(answer.state);
}

function keepReplies(listed: QuestionInList): QuestionInList {
  const { question, replies } = listed;
  const isReply = question !== undefined && !question.isRead && !isOnlyMergeRequest(question.text);
  return { ...listed, question: undefined, replies: isReply ? [...replies, question] : replies };
}

function readQuestionTime({ question, replies }: QuestionInList): string {
  return (question ?? replies.at(-1))?.writtenAt ?? '';
}

function findTest(tests: TestInList[], ticketNumber: number): TestInList | undefined {
  return tests.find(test => test.ticketNumber === ticketNumber);
}
