import {
  isPassedBefore,
  type AppState,
  type ListedHandTest,
  type ResultsProgress,
  type TestInList,
} from '../hand-test.domain';
import { make, writeTestTitle } from './elements';
import { describeAge, describeTime } from './times';

const APP_LINES: Partial<Record<AppState, string>> = {
  starting: 'Its app is starting',
  updating: 'Its app is getting the newest changes from main',
  failed: 'Its app did not start. The work stream is fixing it',
  fixing: 'The work stream is fixing this test',
};

const PROGRESS_LINES: Record<ResultsProgress, string> = {
  undelivered: 'Not delivered yet',
  undeliveredWhileBusy: 'Not delivered yet, its stream is busy',
  working: 'Its stream is working on your results',
  answered: 'Its stream answered and waits for you',
};

export function showList(main: HTMLElement, tests: TestInList[]): void {
  const waiting = tests.filter(test => test.isWaiting);
  const submitted = tests.filter(test => !test.isWaiting);
  const nothing = make('p', { class: 'empty' }, 'Nothing waits for you.');
  const rows = waiting.length === 0 ? [nothing] : waiting.map(makeWaitingRow);
  const groups = [makeGroup('Waiting for you', rows)];

  if (submitted.length > 0) {
    groups.push(makeGroup('Already submitted', submitted.map(makeSubmittedRow)));
  }

  main.replaceChildren(makeHeader(), ...groups);
}

export function showListProblem(main: HTMLElement, message: string): void {
  main.replaceChildren(makeHeader(), make('p', { class: 'empty', role: 'alert' }, message));
}

function makeHeader(): HTMLElement {
  return make('header', { class: 'top' }, make('h1', {}, 'Hand tests'));
}

function makeGroup(title: string, rows: HTMLElement[]): HTMLElement {
  return make('section', { 'aria-label': title }, make('h2', { class: 'group' }, title), ...rows);
}

function makeWaitingRow(test: ListedHandTest): HTMLElement {
  const revised = `Steps revised ${describeTime(test.revisedAt)} (${describeAge(test.revisedAt)})`;
  const lines = [countCases(test), APP_LINES[test.app.state] ?? revised];
  return makeRow(
    test,
    lines.map(line => make('span', {}, line))
  );
}

function makeSubmittedRow(test: TestInList): HTMLElement {
  if (test.submission === undefined) {
    return makeRow(test, [make('span', {}, 'Every test case passed before')]);
  }

  const { submittedAt, passed, failed, unchecked } = test.submission;
  const line = make('span', {}, `Submitted ${describeTime(submittedAt)} · ${passed} passed`);

  if (failed > 0) {
    line.append(', ', make('i', { class: 'bad' }, `${failed} failed`));
  }

  if (unchecked > 0) {
    line.append(`, ${unchecked} not checked`);
  }

  const { progress } = test;
  const progressLines = progress === undefined ? [] : [make('span', {}, PROGRESS_LINES[progress])];
  return makeRow(test, [line, ...progressLines]);
}

function makeRow(test: ListedHandTest, lines: HTMLElement[]): HTMLElement {
  const title = make('b', {}, writeTestTitle(test));
  return make('a', { class: 'test', href: `#${test.ticketNumber}` }, title, ...lines);
}

function countCases({ cases }: ListedHandTest): string {
  const toTest = cases.filter(({ entry }) => !isPassedBefore(entry)).length;
  const noun = cases.length === 1 ? 'test case' : 'test cases';
  return toTest === cases.length
    ? `${cases.length} ${noun}`
    : `${toTest} of ${cases.length} ${noun} to test`;
}
