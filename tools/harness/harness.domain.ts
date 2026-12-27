import { compareMilestones } from '../github/build-order.domain';
import type { GitHub } from '../github/github-client';
import { IN_PROGRESS, TODO, type GitHubSettings } from '../github/github.domain';
import type { StreamNumbers } from './stream-place.domain';
import type { SessionOptions } from './stream-session.domain';

const AREA_LABEL_PREFIX = 'area: ';

export interface OutsideProgram {
  path: string;
  timeoutMilliseconds: number;
}

export interface BackgroundProgram {
  path: string;
  scriptPath: string;
  logPath: string;
}

interface PageProgram extends BackgroundProgram {
  port: number;
  httpsPort: number;
}

interface ContainerPrograms {
  sshPath: string;
  tailscalePath: string;
  programFolder: string;
  imageFilePath: string;
}

export interface HarnessSettings extends GitHubSettings {
  streams: StreamNumbers;
  sessions: SessionOptions;
  macMini: { sshAlias: string };
}

export interface Harness {
  settings: HarnessSettings;
  repositoryFolder: string;
  databasePath: string;
  cloneFolderPrefix: string;
  sessionRecordsFolder: string;
  personalSkillsFolder: string;
  check: BackgroundProgram;
  page: PageProgram;
  containers: ContainerPrograms;
  github: GitHub;
  claude: OutsideProgram;
  git: OutsideProgram;
  npm: OutsideProgram;
  ps: OutsideProgram;
  quickShell: OutsideProgram;
  shell: OutsideProgram;
}

export interface BuildOrderTicket {
  number: number;
  title: string;
  status: string;
  milestone: string | null;
  labels: string[];
  openBlockers?: number;
}

export type PageHarness = Pick<
  Harness,
  'databasePath' | 'page' | 'claude' | 'sessionRecordsFolder'
>;

export interface HeldTicket {
  stream: number;
  ticketNumber: number;
  ticketTitle: string;
}

export type TicketPick<Ticket extends BuildOrderTicket> =
  { kind: 'picked'; stream: number; ticket: Ticket } | { kind: 'none'; reason: string };

interface SkippedTickets {
  held: number[];
  overlapping: number[];
  unlabeled: number[];
  blocked: number[];
  otherStatus: number[];
}

export function pickNextTicket<Ticket extends BuildOrderTicket>(
  buildOrder: Ticket[],
  heldTickets: HeldTicket[],
  streams: number[]
): TicketPick<Ticket> {
  const freeStream = findFreeStream(heldTickets, streams);

  if (freeStream === undefined) {
    return { kind: 'none', reason: describeFullStreams(streams.length) };
  }

  const milestone = findCurrentMilestone(buildOrder);

  if (milestone === undefined) {
    return { kind: 'none', reason: 'The build order has no open ticket.' };
  }

  const milestoneTickets = buildOrder.filter(ticket => ticket.milestone === milestone);
  const candidates = listCandidates(milestoneTickets);
  const heldNumbers = new Set(heldTickets.map(held => held.ticketNumber));
  const unfinishedAreas = collectUnfinishedAreas(buildOrder, heldNumbers);
  const otherStatus = milestoneTickets.filter(ticket => !candidates.includes(ticket));
  const skipped: SkippedTickets = {
    held: [],
    overlapping: [],
    unlabeled: [],
    blocked: [],
    otherStatus: otherStatus.map(ticket => ticket.number),
  };

  for (const ticket of candidates) {
    const areas = listAreaLabels(ticket);

    if (heldNumbers.has(ticket.number)) {
      skipped.held.push(ticket.number);
    } else if (isBlocked(ticket)) {
      skipped.blocked.push(ticket.number);
    } else if (areas.length === 0) {
      skipped.unlabeled.push(ticket.number);
    } else if (areas.some(area => unfinishedAreas.has(area))) {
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

export function listStreamChoices(streams: number[]): string {
  const allButLast = streams.slice(0, -1).join(', ');
  const last = String(streams.at(-1));
  const separator = streams.length > 2 ? ', or ' : ' or ';
  return allButLast === '' ? last : `${allButLast}${separator}${last}`;
}

export function parseStreamNumber(text: string | undefined, streams: number[]): number | undefined {
  const stream = Number(text);
  return streams.includes(stream) ? stream : undefined;
}

export function describeStreamCount(count: number): string {
  return count === 1 ? '1 stream' : `${count} streams`;
}

function describeFullStreams(count: number): string {
  return count === 1 ? 'The only stream holds a ticket.' : `All ${count} streams hold a ticket.`;
}

function findFreeStream(heldTickets: HeldTicket[], streams: number[]): number | undefined {
  const busyStreams = new Set(heldTickets.map(held => held.stream));
  return streams.find(stream => !busyStreams.has(stream));
}

function findCurrentMilestone(buildOrder: BuildOrderTicket[]): string | null | undefined {
  const milestones = buildOrder.map(ticket => ticket.milestone);
  const uniqueMilestones = [...new Set(milestones)];
  const sortedMilestones = uniqueMilestones.sort(compareMilestones);
  return sortedMilestones[0];
}

function listCandidates<Ticket extends BuildOrderTicket>(milestoneTickets: Ticket[]): Ticket[] {
  const inProgress = milestoneTickets.filter(ticket => ticket.status === IN_PROGRESS);
  const todo = milestoneTickets.filter(ticket => ticket.status === TODO);
  return [...inProgress, ...todo];
}

function collectUnfinishedAreas(
  buildOrder: BuildOrderTicket[],
  heldNumbers: Set<number>
): Set<string> {
  const unfinished = buildOrder.filter(
    ticket => heldNumbers.has(ticket.number) || isStartedAndBlocked(ticket)
  );
  const areas = unfinished.flatMap(listAreaLabels);
  return new Set(areas);
}

function isStartedAndBlocked(ticket: BuildOrderTicket): boolean {
  return ticket.status === IN_PROGRESS && isBlocked(ticket);
}

function isBlocked({ openBlockers = 0 }: BuildOrderTicket): boolean {
  return openBlockers > 0;
}

function listAreaLabels(ticket: BuildOrderTicket): string[] {
  return ticket.labels.filter(label => label.startsWith(AREA_LABEL_PREFIX));
}

function describeNoFit(milestone: string | null, skipped: SkippedTickets): string {
  const groups = [
    { label: 'Held by a stream', numbers: skipped.held },
    { label: 'Sharing an area label with unfinished work', numbers: skipped.overlapping },
    { label: 'Waiting for another ticket', numbers: skipped.blocked },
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
