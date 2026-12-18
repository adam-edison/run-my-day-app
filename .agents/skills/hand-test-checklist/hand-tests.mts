import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { lineKinds, splitCases } from './fences.mts';

export interface Places {
  handTestsFolder: string;
  resultsFolder: string;
  passesFolder: string;
  copiesFile: string;
  copyFilesFolder: string;
  copyLogsFolder: string;
  mergeQueueFile: string;
  leftoversFile: string;
  devEnvironmentFile: string;
  devLogFile: string;
  mainCheckout: string;
}

const HAND_TESTS_FOLDER = `${homedir()}/run-my-day-hand-tests`;

export const PLACES: Places = {
  handTestsFolder: HAND_TESTS_FOLDER,
  resultsFolder: `${HAND_TESTS_FOLDER}/results`,
  passesFolder: `${HAND_TESTS_FOLDER}/results/passes`,
  copiesFile: '/tmp/test-copy/copies.json',
  copyFilesFolder: '/tmp/test-copy/copies',
  copyLogsFolder: '/tmp',
  mergeQueueFile: '/tmp/test-copy/merge-queue.json',
  leftoversFile: '/tmp/test-copy/leftovers.json',
  devEnvironmentFile: '/tmp/test-copy/dev-environment.json',
  devLogFile: '/tmp/test-copy/dev-environment.log',
  mainCheckout: resolve(import.meta.dirname, '../../..'),
};

export interface TicketPullRequest {
  number: number;
  headRefName: string;
  isDraft: boolean;
}

export interface QueuedMerge {
  number: number;
  reason: string;
}

export interface TestCase {
  title: string;
  preconditions: string;
  steps: string[];
  expected: string[];
}

export interface HandTest {
  title: string;
  preconditions: string;
  cases: TestCase[];
}

export function readJson<T>(file: string, empty: T): T {
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as T) : empty;
}

export function writeJson(file: string, value: unknown): void {
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function ticketOf(branch: string): string | undefined {
  return branch.match(/^(\d+)-/)?.[1];
}

export function toCopyAddress(text: string, address: string): string {
  return text.replaceAll(/http:\/\/localhost:\d+/g, address);
}

export interface PageCase {
  key: string;
  testCase: TestCase;
}

export function pageCases(cases: TestCase[], address: string): PageCase[] {
  const show = (text: string) => toCopyAddress(text, address);
  return cases.map(testCase => ({
    key: caseKey(testCase),
    testCase: {
      title: show(testCase.title),
      preconditions: show(testCase.preconditions),
      steps: testCase.steps.map(show),
      expected: testCase.expected.map(show),
    },
  }));
}

export function readCopies(places: Places): Record<string, string> {
  return readJson<Record<string, string>>(places.copiesFile, {});
}

export function readMergeQueue(places: Places): QueuedMerge[] {
  return readJson<QueuedMerge[]>(places.mergeQueueFile, []);
}

export function stepsFile(places: Places, ticket: string): string {
  return `${places.handTestsFolder}/test-steps-${ticket}.md`;
}

export function readHandTest(places: Places, ticket: string): HandTest {
  const text = readFileSync(stepsFile(places, ticket), 'utf8');
  const [head = '', ...blocks] = splitCases(text);
  const heading = head.match(/^# (.+)$/m)?.[1] ?? `Ticket ${ticket}`;
  const title = heading.replace(/^Hand test for (#\d+:\s*)?/, '');
  const cases = blocks.map(block => ({
    title: (block.split('\n')[0] ?? '').replace(/^\d+\.\s*/, '').trim(),
    preconditions: readLine(block, 'Preconditions'),
    steps: readList(block, 'Steps'),
    expected: readList(block, 'Expected'),
  }));
  return { title, preconditions: readLine(head, 'Preconditions'), cases };
}

export function listTickets(places: Places): string[] {
  const copies = readCopies(places);
  return readdirSync(places.handTestsFolder)
    .map(name => name.match(/^test-steps-(\d+)\.md$/)?.[1])
    .filter((ticket): ticket is string => Boolean(ticket && copies[ticket]));
}

export function caseKey(testCase: TestCase): string {
  return createHash('sha256').update(JSON.stringify(testCase)).digest('hex').slice(0, 16);
}

export function readPasses(places: Places, ticket: string): Record<string, string> {
  return readJson<Record<string, string>>(`${places.passesFolder}/${ticket}.json`, {});
}

export function casesToTest(places: Places, ticket: string): number {
  const passes = readPasses(places, ticket);
  return readHandTest(places, ticket).cases.filter(testCase => !passes[caseKey(testCase)]).length;
}

export function latestResult(places: Places, ticket: string): string | undefined {
  const folder = places.resultsFolder;
  return readdirSync(folder)
    .filter(name => name.startsWith(`${ticket}-`))
    .map(name => `${folder}/${name}`)
    .sort((first, second) => statSync(second).mtimeMs - statSync(first).mtimeMs)[0];
}

export function resultNotes(report: string): string[] {
  const pattern = /^(\d+)\. \w+\n {3}Notes: (.*(?:\n {3}(?!Screenshot: ).*)*)/gm;
  return [...report.matchAll(pattern)].map(
    ([, step, notes]) => `Case ${step}: ${(notes ?? '').replace(/\n {3}/g, '\n')}`
  );
}

export function passedTickets(places: Places): { ticket: string; notes: string[] }[] {
  return listTickets(places).flatMap(ticket => {
    const result = latestResult(places, ticket);
    if (!result || casesToTest(places, ticket) > 0) return [];
    return [{ ticket, notes: resultNotes(readFileSync(result, 'utf8')) }];
  });
}

export function ticketPullRequests<T extends TicketPullRequest>(ticket: string, open: T[]): T[] {
  return open
    .filter(pullRequest => !pullRequest.isDraft && ticketOf(pullRequest.headRefName) === ticket)
    .sort((first, second) => first.number - second.number);
}

function readList(block: string, label: string): string[] {
  const items: string[] = [];
  const lines = block.split('\n');
  const kinds = lineKinds(lines);
  let inside = false;
  let indent = 0;
  let code: string[] = [];
  lines.forEach((line, index) => {
    const kind = kinds[index];
    if (kind === 'open') [indent, code] = [line.search(/\S/), []];
    if (kind === 'code') code.push(line.slice(Math.min(indent, line.search(/\S|$/))));
    const ownsCode = inside && items.length > 0;
    if (kind === 'close' && ownsCode) items.push(`${items.pop()}\n${code.join('\n')}`);
    if (kind !== 'text') return;
    if (/^[A-Z][a-z]+:/.test(line)) {
      inside = line.startsWith(`${label}:`);
      return;
    }
    const item = line.match(/^\s*(?:\d+\.|-)\s+(.*)$/)?.[1]?.trim();
    if (inside && item) items.push(item);
  });
  return items;
}

function readLine(block: string, label: string): string {
  return block.match(new RegExp(`^${label}:[ \\t]*(\\S.*)$`, 'm'))?.[1]?.trim() ?? '';
}

export interface WaitingState {
  casesToTest: number;
  stepsChangedAt: number;
  submittedAt: number | undefined;
}

export function isWaitingForDeveloper(state: WaitingState): boolean {
  if (state.casesToTest === 0) return false;
  return state.submittedAt === undefined || state.stepsChangedAt > state.submittedAt;
}
