import { isPassedBefore, type AppState } from '../hand-test.domain';
import { make, writeTestTitle } from './elements';
import type { OpenTest } from './entries';
import { describeAge, describeTime } from './times';

const APP_LINES: Partial<Record<AppState, string>> = {
  starting: 'Its app is starting',
  updating: 'Its app is getting the newest changes from main',
  failed: 'Its app did not start. The work stream is fixing it',
  fixing: 'The work stream is fixing this test',
};

export function showList(main: HTMLElement, tests: OpenTest[]): void {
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

function makeWaitingRow(test: OpenTest): HTMLElement {
  const revised = `Steps revised ${describeTime(test.revisedAt)} (${describeAge(test.revisedAt)})`;
  const lines = [countCases(test), APP_LINES[test.app.state] ?? revised];
  return makeRow(
    test,
    lines.map(line => make('span', {}, line))
  );
}

function makeSubmittedRow(test: OpenTest): HTMLElement {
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

  return makeRow(test, [line]);
}

function makeRow(test: OpenTest, lines: HTMLElement[]): HTMLElement {
  const title = make('b', {}, writeTestTitle(test));
  return make('a', { class: 'test', href: `#${test.ticketNumber}` }, title, ...lines);
}

function countCases({ cases }: OpenTest): string {
  const toTest = cases.filter(({ entry }) => !isPassedBefore(entry)).length;
  const noun = cases.length === 1 ? 'test case' : 'test cases';
  return toTest === cases.length
    ? `${cases.length} ${noun}`
    : `${toTest} of ${cases.length} ${noun} to test`;
}
