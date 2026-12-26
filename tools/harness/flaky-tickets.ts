import { listOpenProjectTickets, setTicketStatus } from '../github/build-order';
import { compareMilestones } from '../github/build-order.domain';
import { addComment, listComments } from '../github/comments';
import { fileTicket, placeTicket } from '../github/file-ticket';
import type { GitHub } from '../github/github-client';
import { TODO, type ProjectTicket, type Ticket } from '../github/github.domain';
import { listMilestones } from '../github/repository';
import { listDeveloperTickets } from '../github/tickets';
import {
  listFinishedScheduledRuns,
  listJobAnnotations,
  type FinishedRun,
} from '../github/workflow-runs';
import {
  findFlakyTests,
  hasRunLink,
  isTicketOfTest,
  writeRunComment,
  writeTicketBody,
  writeTicketTitle,
  type FlakyTest,
} from './flaky-tests.domain';
import type { Harness } from './harness.domain';
import { describeHarnessError, HarnessError } from './harness.error';
import { chooseUnreadRuns, saveRunRead } from './read-test-runs';

const WORKFLOW_FILE = 'browser-tests.yaml';
const MAIN_JOB = 'Browser tests on main';
const TESTS_LABEL = 'area: tests';

interface TicketPlace {
  milestone: string;
  lastTicket: ProjectTicket;
}

export async function fileFlakyTests(harness: Harness): Promise<string[]> {
  const { github } = harness;
  const lines: string[] = [];
  const filedTickets: Ticket[] = [];

  try {
    const finishedRuns = await listFinishedScheduledRuns(github, WORKFLOW_FILE);
    const oldestFirst = chooseUnreadRuns(harness, finishedRuns).reverse();

    for (const run of oldestFirst) {
      const runLines = await reportRun(github, run, filedTickets);
      lines.push(...runLines);
      saveRunRead(harness, run);
    }
  } catch (error) {
    lines.push(`Not every flaky browser test was filed. ${describeHarnessError(error)}`);
  }

  return lines;
}

async function reportRun(
  github: GitHub,
  run: FinishedRun,
  filedTickets: Ticket[]
): Promise<string[]> {
  const annotations = await listJobAnnotations(github, run.id, MAIN_JOB);
  const tests = findFlakyTests(annotations);

  if (tests.length === 0) {
    return [];
  }

  const listedTickets = await listDeveloperTickets(github);
  const lines: string[] = [];

  for (const test of tests) {
    const tickets = [...filedTickets, ...listedTickets];
    const ticketsOfTest = tickets.filter(({ body }) => isTicketOfTest(body, test));
    const reported = await reportTest(github, test, { runUrl: run.url, ticketsOfTest });
    filedTickets.push(...reported.filed);
    lines.push(reported.line);
  }

  return lines;
}

async function reportTest(
  github: GitHub,
  test: FlakyTest,
  { runUrl, ticketsOfTest }: { runUrl: string; ticketsOfTest: Ticket[] }
): Promise<{ filed: Ticket[]; line: string }> {
  const reported = await findTicketWithRun(github, ticketsOfTest, runUrl);

  if (reported !== undefined) {
    await finishFiling(github, reported);
    return { filed: [], line: `#${reported.number} already names the flaky run ${runUrl}` };
  }

  const openTicket = ticketsOfTest.find(ticket => ticket.isOpen);

  if (openTicket !== undefined) {
    await addComment(github, openTicket.number, writeRunComment(test, runUrl));
    return { filed: [], line: `#${openTicket.number} got a comment about the flaky run ${runUrl}` };
  }

  const { milestone, lastTicket } = await findPlace(github);
  const newTicket = {
    title: writeTicketTitle(test),
    body: writeTicketBody(test, runUrl),
    milestone,
    labels: [TESTS_LABEL],
  };
  const filed = await fileTicket(github, newTicket, lastTicket.number);
  return { filed: [filed], line: `#${filed.number} is filed for the flaky run ${runUrl}` };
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

  if (placed === undefined) {
    const { lastTicket } = await findPlace(github);
    await placeTicket(github, ticket, lastTicket);
    return;
  }

  if (placed.status === '') {
    await setTicketStatus(github, placed.itemId, TODO);
  }
}

async function findPlace(github: GitHub): Promise<TicketPlace> {
  const milestones = await listMilestones(github);
  const openMilestones = new Set(milestones.map(({ title }) => title));
  const projectTickets = await listOpenProjectTickets(github);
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
