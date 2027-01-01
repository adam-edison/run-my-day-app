import { compareMilestones, sortInBuildOrder } from '../github/build-order.domain';
import type { GitHub } from '../github/github-client';
import { IN_PROGRESS, TODO, type GitHubSettings } from '../github/github.domain';
import type { StreamNumbers } from './stream-place.domain';
import type { SessionOptions } from './stream-session.domain';

const AREA_LABEL_PREFIX = 'area: ';
const MOST_TICKETS_IN_AN_AREA = 2;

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
  transcriptsFolder: string;
  personalSkillsFolder: string;
  check: BackgroundProgram;
  page: PageProgram;
  containers: ContainerPrograms;
  github: GitHub;
  caffeinate: OutsideProgram;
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
  isMilestoneOpen?: boolean;
  labels: string[];
  openBlockers?: number;
}

export type PageHarness = Pick<Harness, 'databasePath' | 'page'>;

export interface HeldTicket {
  stream: number;
  ticketNumber: number;
  ticketTitle: string;
}

export type TicketPick<Ticket extends BuildOrderTicket> =
  { kind: 'picked'; stream: number; ticket: Ticket } | { kind: 'none'; reason: string };

export function pickNextTicket<Ticket extends BuildOrderTicket>(
  buildOrder: Ticket[],
  heldTickets: HeldTicket[],
  streams: number[]
): TicketPick<Ticket> {
  const freeStream = findFreeStream(heldTickets, streams);

  if (freeStream === undefined) {
    return { kind: 'none', reason: describeFullStreams(streams.length) };
  }

  if (buildOrder.length === 0) {
    return { kind: 'none', reason: 'The build order has no open ticket.' };
  }

  const heldNumbers = new Set(heldTickets.map(held => held.ticketNumber));
  const unfinished = buildOrder.filter(
    ticket => heldNumbers.has(ticket.number) || isStartedAndBlocked(ticket)
  );
  const held = buildOrder.filter(ticket => heldNumbers.has(ticket.number));
  const unfinishedAreas = new Set(unfinished.flatMap(listAreaLabels));
  const startable = buildOrder.filter(
    ticket =>
      !heldNumbers.has(ticket.number) &&
      !isBlocked(ticket) &&
      isWaitingForStream(ticket) &&
      hasRoomInAreas(ticket, held)
  );
  const byOverlap = startable.sort(
    (first, second) =>
      countSharedAreas(first, unfinishedAreas) - countSharedAreas(second, unfinishedAreas)
  );
  const [ticket] = sortInBuildOrder(byOverlap);
  return ticket === undefined
    ? { kind: 'none', reason: describeNoStart(buildOrder, heldNumbers) }
    : { kind: 'picked', stream: freeStream, ticket };
}

export function findCurrentMilestone(buildOrder: BuildOrderTicket[]): string | null {
  const openMilestones = buildOrder.filter(({ isMilestoneOpen = true }) => isMilestoneOpen);
  const milestones = openMilestones.map(ticket => ticket.milestone);
  return milestones.sort(compareMilestones)[0] ?? null;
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

export function listAreaLabels({ labels }: Pick<BuildOrderTicket, 'labels'>): string[] {
  return labels.filter(label => label.startsWith(AREA_LABEL_PREFIX));
}

export function hasSharedArea(first: string[], second: string[]): boolean {
  return first.length === 0 || second.length === 0 || first.some(area => second.includes(area));
}

function describeFullStreams(count: number): string {
  return count === 1 ? 'The only stream holds a ticket.' : `All ${count} streams hold a ticket.`;
}

function findFreeStream(heldTickets: HeldTicket[], streams: number[]): number | undefined {
  const busyStreams = new Set(heldTickets.map(held => held.stream));
  return streams.find(stream => !busyStreams.has(stream));
}

function hasRoomInAreas(ticket: BuildOrderTicket, held: BuildOrderTicket[]): boolean {
  const ownAreas = listAreaLabels(ticket);
  const areas = ownAreas.length === 0 ? held.flatMap(listAreaLabels) : ownAreas;
  return areas.every(area => {
    const inArea = held.filter(other => hasSharedArea([area], listAreaLabels(other)));
    return inArea.length < MOST_TICKETS_IN_AN_AREA;
  });
}

function isStartedAndBlocked(ticket: BuildOrderTicket): boolean {
  return ticket.status === IN_PROGRESS && isBlocked(ticket);
}

function isBlocked({ openBlockers = 0 }: BuildOrderTicket): boolean {
  return openBlockers > 0;
}

function isWaitingForStream({ status }: BuildOrderTicket): boolean {
  return status === IN_PROGRESS || status === TODO;
}

function countSharedAreas(ticket: BuildOrderTicket, unfinishedAreas: Set<string>): number {
  const areas = listAreaLabels(ticket);
  return areas.length === 0
    ? unfinishedAreas.size
    : areas.filter(area => unfinishedAreas.has(area)).length;
}

function describeNoStart(buildOrder: BuildOrderTicket[], heldNumbers: Set<number>): string {
  const held = buildOrder.filter(ticket => heldNumbers.has(ticket.number));
  const others = buildOrder.filter(ticket => !heldNumbers.has(ticket.number));
  const groups = [
    { label: 'Held by a stream', tickets: held },
    { label: 'Waiting for another ticket', tickets: others.filter(isWaitingForStream) },
    {
      label: 'Not In Progress or Todo',
      tickets: others.filter(ticket => !isWaitingForStream(ticket)),
    },
  ];
  const filledGroups = groups.filter(group => group.tickets.length > 0);
  const groupTexts = filledGroups.map(group => `${group.label}: ${formatNumbers(group.tickets)}.`);
  return ['No open ticket can start.', ...groupTexts].join(' ');
}

function formatNumbers(tickets: BuildOrderTicket[]): string {
  const references = tickets.map(({ number }) => `#${number}`);
  return references.join(', ');
}
