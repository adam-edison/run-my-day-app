export const STREAM_NUMBERS = [1, 2, 3, 4];

const AREA_LABEL_PREFIX = 'area: ';
const IN_PROGRESS = 'In Progress';
const TODO = 'Todo';

export interface OutsideProgram {
  path: string;
  timeoutMilliseconds: number;
}

export interface BuildOrderTicket {
  number: number;
  title: string;
  status: string;
  milestone: string | null;
  labels: string[];
}

export interface HeldTicket {
  stream: number;
  ticketNumber: number;
  ticketTitle: string;
}

export type TicketPick =
  { kind: 'picked'; stream: number; ticket: BuildOrderTicket } | { kind: 'none'; reason: string };

interface SkippedTickets {
  held: number[];
  overlapping: number[];
  unlabeled: number[];
}

export function pickNextTicket(
  buildOrder: BuildOrderTicket[],
  heldTickets: HeldTicket[]
): TicketPick {
  const freeStream = findFreeStream(heldTickets);

  if (freeStream === undefined) {
    return { kind: 'none', reason: `All ${STREAM_NUMBERS.length} streams hold a ticket.` };
  }

  const milestone = findCurrentMilestone(buildOrder);

  if (milestone === undefined) {
    return { kind: 'none', reason: 'The build order has no open ticket.' };
  }

  const candidates = listCandidates(buildOrder, milestone);
  const heldAreas = collectHeldAreas(buildOrder, heldTickets);
  const heldNumbers = new Set(heldTickets.map(held => held.ticketNumber));
  const skipped: SkippedTickets = { held: [], overlapping: [], unlabeled: [] };

  for (const ticket of candidates) {
    const areas = listAreaLabels(ticket);

    if (heldNumbers.has(ticket.number)) {
      skipped.held.push(ticket.number);
    } else if (areas.length === 0) {
      skipped.unlabeled.push(ticket.number);
    } else if (areas.some(area => heldAreas.has(area))) {
      skipped.overlapping.push(ticket.number);
    } else {
      return { kind: 'picked', stream: freeStream, ticket };
    }
  }

  return { kind: 'none', reason: describeNoFit(milestone, skipped) };
}

export function parseStreamNumber(text: string | undefined): number | undefined {
  const stream = Number(text);
  return STREAM_NUMBERS.includes(stream) ? stream : undefined;
}

export function describeStreams(heldTickets: HeldTicket[]): string[] {
  return STREAM_NUMBERS.map(stream => {
    const held = heldTickets.find(ticket => ticket.stream === stream);
    const holding = held === undefined ? 'free' : `#${held.ticketNumber} ${held.ticketTitle}`;
    return `Stream ${stream}: ${holding}`;
  });
}

function findFreeStream(heldTickets: HeldTicket[]): number | undefined {
  const busyStreams = new Set(heldTickets.map(held => held.stream));
  return STREAM_NUMBERS.find(stream => !busyStreams.has(stream));
}

function findCurrentMilestone(buildOrder: BuildOrderTicket[]): string | null | undefined {
  const milestones = buildOrder.map(ticket => ticket.milestone);
  const uniqueMilestones = [...new Set(milestones)];
  const sortedMilestones = uniqueMilestones.sort(compareMilestones);
  return sortedMilestones[0];
}

function compareMilestones(first: string | null, second: string | null): number {
  if (first === second) {
    return 0;
  }

  if (first === null) {
    return 1;
  }

  if (second === null) {
    return -1;
  }

  return first.localeCompare(second);
}

function listCandidates(
  buildOrder: BuildOrderTicket[],
  milestone: string | null
): BuildOrderTicket[] {
  const milestoneTickets = buildOrder.filter(ticket => ticket.milestone === milestone);
  const inProgress = milestoneTickets.filter(ticket => ticket.status === IN_PROGRESS);
  const todo = milestoneTickets.filter(ticket => ticket.status === TODO);
  return [...inProgress, ...todo];
}

function collectHeldAreas(buildOrder: BuildOrderTicket[], heldTickets: HeldTicket[]): Set<string> {
  const heldNumbers = new Set(heldTickets.map(held => held.ticketNumber));
  const heldInBuildOrder = buildOrder.filter(ticket => heldNumbers.has(ticket.number));
  const areas = heldInBuildOrder.flatMap(listAreaLabels);
  return new Set(areas);
}

function listAreaLabels(ticket: BuildOrderTicket): string[] {
  return ticket.labels.filter(label => label.startsWith(AREA_LABEL_PREFIX));
}

function describeNoFit(milestone: string | null, skipped: SkippedTickets): string {
  const milestoneName = milestone === null ? 'the tickets with no milestone' : `"${milestone}"`;
  const groups = [
    { label: 'Held by a stream', numbers: skipped.held },
    { label: 'Sharing an area label with a held ticket', numbers: skipped.overlapping },
    { label: 'With no area label', numbers: skipped.unlabeled },
  ];
  const filledGroups = groups.filter(group => group.numbers.length > 0);
  const groupTexts = filledGroups.map(group => `${group.label}: ${formatNumbers(group.numbers)}.`);
  const waiting = `Nothing in ${milestoneName} fits, and the next milestone waits until it is closed.`;
  return [waiting, ...groupTexts].join(' ');
}

function formatNumbers(numbers: number[]): string {
  const references = numbers.map(number => `#${number}`);
  return references.join(', ');
}
