import type { IncomingMessage } from 'node:http';

import { readFinishedTicket } from '../finished-tickets';
import type { PageHarness } from '../harness.domain';
import { inTransaction, listHeldTickets, withProgressStore } from '../progress-store';
import type { CasePlace } from './entry-store';
import type { CaseResult, ListedHandTest } from './hand-test.domain';
import { readHandTest } from './hand-test-store';
import { saveEntryFromPage } from './older-page';
import { readPageFile } from './page-files';
import { readPageList } from './page-list';
import {
  answerJson,
  readBody,
  readJsonBody,
  RefusedRequest,
  type PageAnswer,
} from './page-request';
import { saveReadReplies } from './read-replies';
import {
  deleteScreenshot,
  readPicture,
  readScreenshot,
  saveScreenshot,
  toScreenshotPath,
} from './screenshot-files';
import { readStreamAnswer, saveStreamAnswer } from './stream-answers';
import { findSentPicture } from './stream-questions';
import { submitResults } from './submit-results';

const RESULTS: unknown[] = ['passed', 'failed', null, undefined];
const NOTES_TYPES = ['string', 'undefined'];
const GONE = 'This hand test is no longer on the page.';
const OLD_PAGE = 'This page is old. Your text stays when you load the page again. Then send it.';
const ENDED = 'No work stream works on this ticket any more.';
const STILL_SENDING = 'Your last answer is still on its way. Send again in a minute.';
const TIME = /^\d{4}-\d\d-\d\dT[\d:.]+Z$/;
const LONGEST_ANSWER = 100_000;

interface RouteRequest {
  harness: PageHarness;
  request: IncomingMessage;
  parts: string[];
}

interface Route {
  method: string;
  pattern: RegExp;
  answer: (routeRequest: RouteRequest) => Promise<PageAnswer>;
}

const ROUTES: Route[] = [
  { method: 'GET', pattern: /^\/api\/tests$/, answer: answerTests },
  { method: 'GET', pattern: /^\/api\/tests\/(\d+)$/, answer: answerTest },
  { method: 'PUT', pattern: /^\/api\/tests\/(\d+)\/cases\/([0-9a-f]{16})$/, answer: changeEntry },
  {
    method: 'POST',
    pattern: /^\/api\/tests\/(\d+)\/cases\/([0-9a-f]{16})\/screenshots$/,
    answer: addPicture,
  },
  { method: 'POST', pattern: /^\/api\/tests\/(\d+)\/submission$/, answer: submit },
  { method: 'POST', pattern: /^\/api\/questions\/(\d+)\/answer$/, answer: sendAnswer },
  { method: 'POST', pattern: /^\/api\/questions\/(\d+)\/read$/, answer: markRead },
  {
    method: 'GET',
    pattern: /^\/questions\/(\d+)\/pictures\/([\w-]+)$/,
    answer: answerSentPicture,
  },
  { method: 'GET', pattern: /^\/screenshots\/([\w-]+\.\w+)$/, answer: answerPicture },
  { method: 'DELETE', pattern: /^\/screenshots\/([\w-]+\.\w+)$/, answer: removePicture },
];

export async function answerRequest(
  harness: PageHarness,
  request: IncomingMessage
): Promise<PageAnswer> {
  const { pathname } = new URL(request.url ?? '/', 'http://localhost');
  const file = request.method === 'GET' ? await readPageFile(pathname) : undefined;

  if (file !== undefined) {
    return file;
  }

  for (const { method, pattern, answer } of ROUTES) {
    const match = method === request.method ? pattern.exec(pathname) : null;

    if (match !== null) {
      return answer({ harness, request, parts: match.slice(1) });
    }
  }

  throw new RefusedRequest(404, 'The hand test page has nothing here.');
}

async function answerTests({ harness }: RouteRequest): Promise<PageAnswer> {
  const list = await readPageList(harness);
  return answerJson(list);
}

function answerTest({ harness, parts }: RouteRequest): Promise<PageAnswer> {
  const handTest = requireHandTest(harness, Number(parts[0]));
  return Promise.resolve(answerJson(handTest));
}

async function changeEntry({ harness, request, parts }: RouteRequest): Promise<PageAnswer> {
  const { result, notes } = await readJsonBody(request);

  if (!RESULTS.includes(result) || !NOTES_TYPES.includes(typeof notes)) {
    throw new RefusedRequest(400, 'This is not a result or a note.');
  }

  const place = readPlace(harness, parts);
  const changes = {
    ...(result === undefined ? {} : { result: result as CaseResult | null }),
    ...(notes === undefined ? {} : { notes: notes as string }),
  };
  withProgressStore(harness.databasePath, database =>
    inTransaction(database, () => saveEntryFromPage(database, place, changes))
  );
  return answerJson({});
}

async function addPicture({ harness, request, parts }: RouteRequest): Promise<PageAnswer> {
  const content = await readBody(request);
  const place = readPlace(harness, parts);
  const fileName = await saveScreenshot(harness, place, content);

  if (fileName === undefined) {
    throw new RefusedRequest(415, 'That file is not a PNG, JPEG, or WebP picture.');
  }

  return answerJson({ fileName }, 201);
}

async function submit({ harness, request, parts }: RouteRequest): Promise<PageAnswer> {
  const { revision } = await readJsonBody(request);
  const { ticketNumber } = requireHandTest(harness, Number(parts[0]));
  const submission = withProgressStore(harness.databasePath, database =>
    inTransaction(database, () =>
      submitResults(database, {
        ticketNumber,
        revision: Number(revision),
        toPath: fileName => toScreenshotPath(harness, ticketNumber, fileName),
      })
    )
  );

  if (submission === undefined) {
    throw new RefusedRequest(409, 'There are no new results to send.');
  }

  return answerJson(submission);
}

async function sendAnswer({ harness, request, parts }: RouteRequest): Promise<PageAnswer> {
  const { question, text } = await readJsonBody(request);

  if (typeof question !== 'string') {
    throw new RefusedRequest(400, OLD_PAGE);
  }

  if (typeof text !== 'string' || text.trim() === '' || text.length > LONGEST_ANSWER) {
    throw new RefusedRequest(400, 'This is not a text to send.');
  }

  const ticketNumber = Number(parts[0]);
  withProgressStore(harness.databasePath, database =>
    inTransaction(database, () => {
      const isHeld = listHeldTickets(database).some(held => held.ticketNumber === ticketNumber);

      if (!isHeld || readFinishedTicket(database, ticketNumber)?.isSessionDone === true) {
        throw new RefusedRequest(409, ENDED);
      }

      if (readStreamAnswer(database, ticketNumber)?.isDelivered === false) {
        throw new RefusedRequest(409, STILL_SENDING);
      }

      saveStreamAnswer(database, ticketNumber, { question, text: text.trim() });
    })
  );
  return answerJson({});
}

async function markRead({ harness, request, parts }: RouteRequest): Promise<PageAnswer> {
  const { readUntil } = await readJsonBody(request);

  if (typeof readUntil !== 'string' || !TIME.test(readUntil)) {
    throw new RefusedRequest(400, OLD_PAGE);
  }

  withProgressStore(harness.databasePath, database =>
    saveReadReplies(database, Number(parts[0]), readUntil)
  );
  return answerJson({});
}

async function answerSentPicture({ harness, parts }: RouteRequest): Promise<PageAnswer> {
  const sent = await findSentPicture(harness, Number(parts[0]), parts[1] ?? '');
  const picture = sent === undefined ? undefined : await readPicture(sent.path);

  if (picture === undefined) {
    throw new RefusedRequest(404, 'This picture is no longer on the page.');
  }

  return { status: 200, ...picture };
}

async function answerPicture({ harness, parts }: RouteRequest): Promise<PageAnswer> {
  const picture = await readScreenshot(harness, parts[0] ?? '');

  if (picture === undefined) {
    throw new RefusedRequest(404, 'This screenshot is no longer on the page.');
  }

  return { status: 200, ...picture };
}

function removePicture({ harness, parts }: RouteRequest): Promise<PageAnswer> {
  deleteScreenshot(harness, parts[0] ?? '');
  return Promise.resolve(answerJson({}));
}

function readPlace(harness: PageHarness, [numberText, caseKey = '']: string[]): CasePlace {
  const { ticketNumber } = requireHandTest(harness, Number(numberText));
  return { ticketNumber, caseKey };
}

function requireHandTest(harness: PageHarness, ticketNumber: number): ListedHandTest {
  const handTest = withProgressStore(harness.databasePath, database =>
    readHandTest(database, ticketNumber)
  );

  if (handTest === undefined) {
    throw new RefusedRequest(404, GONE);
  }

  return handTest;
}
