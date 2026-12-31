import { findChatAddress, listClaudeSessions } from '../claude-sessions';
import { readFinishedTicket } from '../finished-tickets';
import type { PageHarness } from '../harness.domain';
import { describeHarnessError } from '../harness.error';
import { listSavedPlaces } from '../place-store';
import { listHeldTickets, withProgressStore } from '../progress-store';
import type { ClaudeSession } from '../stream-session.domain';
import {
  isReadyToTest,
  type PageList,
  type PullRequestInList,
  type QuestionInList,
  type TestInList,
} from './hand-test.domain';
import { listHandTests } from './hand-test-store';
import { isMergeQuestion } from './merge-question.domain';
import { listOpenPullRequests } from './open-pull-requests';
import { findStream, readResultsState } from './results-progress';
import { readStreamWords } from './stream-questions';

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
  const asked = questions.filter(({ ticketNumber }) => !approved.includes(ticketNumber));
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
  const answered = questions.filter(({ answer }) => answer !== undefined);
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
      ...stream,
      ticketNumber,
      mayOnlyReport: isFinished || test?.isWaiting === true,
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
    .filter(({ question, answer }) => question !== undefined || answer !== undefined)
    .sort(
      (first, second) =>
        readQuestionTime(first).localeCompare(readQuestionTime(second)) ||
        first.ticketNumber - second.ticketNumber
    );
}

function readQuestionTime({ question }: QuestionInList): string {
  return question?.writtenAt ?? '';
}

function findTest(tests: TestInList[], ticketNumber: number): TestInList | undefined {
  return tests.find(test => test.ticketNumber === ticketNumber);
}
