import { listOpenProjectTickets, moveInBuildOrder, setTicketStatus } from '../github/build-order';
import { compareMilestones } from '../github/build-order.domain';
import { addComment, listComments } from '../github/comments';
import { placeTicket } from '../github/file-ticket';
import type { GitHub } from '../github/github-client';
import { TODO, type ProjectTicket, type Ticket } from '../github/github.domain';
import { GitHubError } from '../github/github.error';
import { listMilestones } from '../github/repository';
import { createTicket, listDeveloperTickets, readTicket } from '../github/tickets';
import {
  listFinishedScheduledRuns,
  listJobAnnotations,
  type FinishedRun,
} from '../github/workflow-runs';
import {
  chooseUnreadRuns,
  listFiledNumbers,
  saveFiledNumber,
  saveRunRead,
} from './flaky-test-store';
import {
  findFlakyTests,
  hasRunLink,
  isSummaryCut,
  isTicketOfTest,
  writeRunComment,
  writeTicketBody,
  writeTicketTitle,
  type FlakyTest,
} from './flaky-tests.domain';
import type { Harness } from './harness.domain';
import { describeHarnessError, HarnessError } from './harness.error';

const WORKFLOW_FILE = 'browser-tests.yaml';
const MAIN_JOB = 'Browser tests on main';
const TESTS_LABEL = 'area: tests';
const REMOVED_STATUSES = [404, 410];
const UNSTARTED_STATUSES = ['', TODO];

interface TicketPlace {
  milestone: string;
  lastTicket: ProjectTicket;
}

export async function fileFlakyTests(harness: Harness): Promise<string[]> {
  const lines: string[] = [];

  try {
    const finishedRuns = await listFinishedScheduledRuns(harness.github, WORKFLOW_FILE);
    const oldestFirst = chooseUnreadRuns(harness, finishedRuns).reverse();

    for (const run of oldestFirst) {
      const runLines = await reportRun(harness, run);
      lines.push(...runLines);
      saveRunRead(harness, run);
    }
  } catch (error) {
    lines.push(`Not every flaky browser test was filed. ${describeHarnessError(error)}`);
  }

  return lines;
}

async function reportRun(harness: Harness, run: FinishedRun): Promise<string[]> {
  const annotations = await listJobAnnotations(harness.github, run.id, MAIN_JOB);
  const tests = findFlakyTests(annotations);
  const lines = isSummaryCut(annotations)
    ? [`GitHub cut the list of tests of ${run.url}, so a flaky test can be missing`]
    : [];

  if (tests.length === 0) {
    return lines;
  }

  const listedTickets = await listDeveloperTickets(harness.github);

  for (const test of tests) {
    const ticketsOfTest = await findTicketsOfTest(harness, test, listedTickets);
    const line = await reportTest(harness, test, { runUrl: run.url, ticketsOfTest });
    lines.push(line);
  }

  return lines;
}

async function reportTest(
  harness: Harness,
  test: FlakyTest,
  { runUrl, ticketsOfTest }: { runUrl: string; ticketsOfTest: Ticket[] }
): Promise<string> {
  const { github } = harness;
  const reported = await findTicketWithRun(github, ticketsOfTest, runUrl);

  if (reported !== undefined) {
    await finishFiling(github, reported);
    return `#${reported.number} already names the flaky run ${runUrl}`;
  }

  const openTicket = ticketsOfTest.find(ticket => ticket.isOpen);

  if (openTicket !== undefined) {
    await addComment(github, openTicket.number, writeRunComment(test, runUrl));
    return `#${openTicket.number} got a comment about the flaky run ${runUrl}`;
  }

  const { milestone, lastTicket } = await findPlace(github, await listOpenProjectTickets(github));
  const created = await createTicket(github, {
    title: writeTicketTitle(test),
    body: writeTicketBody(test, runUrl),
    milestone,
    labels: [TESTS_LABEL],
  });
  saveFiledNumber(harness, test, created.number);
  await placeTicket(github, created, lastTicket);
  return `#${created.number} is filed for the flaky run ${runUrl}`;
}

async function findTicketsOfTest(
  harness: Harness,
  test: FlakyTest,
  listedTickets: Ticket[]
): Promise<Ticket[]> {
  const filedNumbers = listFiledNumbers(harness, test);
  const filed = await Promise.all(
    filedNumbers.map(number => readExistingTicket(harness.github, number))
  );
  const listed = listedTickets.filter(
    ({ number, body }) => !filedNumbers.includes(number) && isTicketOfTest(body, test)
  );
  return [...filed.flat(), ...listed];
}

async function readExistingTicket(github: GitHub, number: number): Promise<Ticket[]> {
  try {
    return [await readTicket(github, number)];
  } catch (error) {
    if (error instanceof GitHubError && REMOVED_STATUSES.includes(error.status ?? 0)) {
      return [];
    }

    throw error;
  }
}

async function findTicketWithRun(
  github: GitHub,
  tickets: Ticket[],
  runUrl: string
): Promise<Ticket | undefined> {
  for (const ticket of tickets) {
    if (hasRunLink(ticket.body, runUrl)) {
      return ticket;
    }

    const comments = await listComments(github, ticket.number);
    const ownComments = comments.filter(
      ({ author }) => author === github.settings.developerAccount
    );

    if (ownComments.some(({ body }) => hasRunLink(body, runUrl))) {
      return ticket;
    }
  }

  return undefined;
}

async function finishFiling(github: GitHub, ticket: Ticket): Promise<void> {
  if (!ticket.isOpen) {
    return;
  }

  const projectTickets = await listOpenProjectTickets(github);
  const placed = projectTickets.find(({ number }) => number === ticket.number);

  if (placed !== undefined && !UNSTARTED_STATUSES.includes(placed.status)) {
    return;
  }

  const otherTickets = projectTickets.filter(({ number }) => number !== ticket.number);
  const { lastTicket } = await findPlace(github, otherTickets);

  if (placed === undefined) {
    await placeTicket(github, ticket, lastTicket);
    return;
  }

  await setTicketStatus(github, placed.itemId, TODO);
  await moveInBuildOrder(github, placed.itemNodeId, lastTicket.itemNodeId);
}

async function findPlace(github: GitHub, projectTickets: ProjectTicket[]): Promise<TicketPlace> {
  const milestones = await listMilestones(github);
  const openMilestones = new Set(milestones.map(({ title }) => title));
  const milestoneTickets = projectTickets.flatMap(ticket =>
    ticket.milestone !== null && openMilestones.has(ticket.milestone)
      ? [{ milestone: ticket.milestone, lastTicket: ticket }]
      : []
  );
  const [earliest] = [...milestoneTickets].sort((first, second) =>
    compareMilestones(first.milestone, second.milestone)
  );
  const place = milestoneTickets
    .filter(({ milestone }) => milestone === earliest?.milestone)
    .at(-1);

  if (place === undefined) {
    throw new HarnessError('No open milestone has an open ticket in the build order');
  }

  return place;
}
