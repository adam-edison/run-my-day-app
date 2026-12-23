export const STREAM_NUMBERS = [1, 2, 3, 4];

const AREA_LABEL_PREFIX = 'area: ';
const IN_PROGRESS = 'In Progress';
const TODO = 'Todo';

export interface OutsideProgram {
  path: string;
  timeoutMilliseconds: number;
}

interface CheckProgram {
  path: string;
  scriptPath: string;
  logPath: string;
}

interface BuildOrderProject {
  owner: string;
  number: number;
  statusFieldId: number;
}

export interface HarnessSettings {
  developerAccount: string;
  buildOrderProject: BuildOrderProject;
}

export interface Harness {
  settings: HarnessSettings;
  repositoryFolder: string;
  databasePath: string;
  cloneFolderPrefix: string;
  sessionRecordsFolder: string;
  personalSkillsFolder: string;
  check: CheckProgram;
  gh: OutsideProgram;
  claude: OutsideProgram;
  git: OutsideProgram;
  npm: OutsideProgram;
  ps: OutsideProgram;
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
  otherStatus: number[];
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

  const milestoneTickets = buildOrder.filter(ticket => ticket.milestone === milestone);
  const candidates = listCandidates(milestoneTickets);
  const heldNumbers = new Set(heldTickets.map(held => held.ticketNumber));
  const heldAreas = collectHeldAreas(buildOrder, heldNumbers);
  const otherStatus = milestoneTickets.filter(ticket => !candidates.includes(ticket));
  const skipped: SkippedTickets = {
    held: [],
    overlapping: [],
    unlabeled: [],
    otherStatus: otherStatus.map(ticket => ticket.number),
  };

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

export function describeTicket(ticketNumber: number, ticketTitle: string): string {
  return `#${ticketNumber} ${ticketTitle}`;
}

export function listStreamChoices(): string {
  const allButLast = STREAM_NUMBERS.slice(0, -1).join(', ');
  return `${allButLast}, or ${STREAM_NUMBERS.at(-1)}`;
}

export function parseStreamNumber(text: string | undefined): number | undefined {
  const stream = Number(text);
  return STREAM_NUMBERS.includes(stream) ? stream : undefined;
}

export function describeStreams(heldTickets: HeldTicket[]): string[] {
  return STREAM_NUMBERS.map(stream => {
    const held = heldTickets.find(ticket => ticket.stream === stream);
    const holding =
      held === undefined ? 'free' : describeTicket(held.ticketNumber, held.ticketTitle);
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

function listCandidates(milestoneTickets: BuildOrderTicket[]): BuildOrderTicket[] {
  const inProgress = milestoneTickets.filter(ticket => ticket.status === IN_PROGRESS);
  const todo = milestoneTickets.filter(ticket => ticket.status === TODO);
  return [...inProgress, ...todo];
}

function collectHeldAreas(buildOrder: BuildOrderTicket[], heldNumbers: Set<number>): Set<string> {
  const heldInBuildOrder = buildOrder.filter(ticket => heldNumbers.has(ticket.number));
  const areas = heldInBuildOrder.flatMap(listAreaLabels);
  return new Set(areas);
}

function listAreaLabels(ticket: BuildOrderTicket): string[] {
  return ticket.labels.filter(label => label.startsWith(AREA_LABEL_PREFIX));
}

function describeNoFit(milestone: string | null, skipped: SkippedTickets): string {
  const groups = [
    { label: 'Held by a stream', numbers: skipped.held },
    { label: 'Sharing an area label with a held ticket', numbers: skipped.overlapping },
    { label: 'With no area label', numbers: skipped.unlabeled },
    { label: 'Not In Progress or Todo', numbers: skipped.otherStatus },
  ];
  const filledGroups = groups.filter(group => group.numbers.length > 0);
  const groupTexts = filledGroups.map(group => `${group.label}: ${formatNumbers(group.numbers)}.`);
  return [describeWaiting(milestone), ...groupTexts].join(' ');
}

function describeWaiting(milestone: string | null): string {
  if (milestone === null) {
    return 'Nothing without a milestone fits.';
  }

  const nextMilestone = `The next milestone starts only when every ticket in "${milestone}" is closed.`;
  return `Nothing in "${milestone}" fits. ${nextMilestone}`;
}

function formatNumbers(numbers: number[]): string {
  const references = numbers.map(number => `#${number}`);
  return references.join(', ');
}
