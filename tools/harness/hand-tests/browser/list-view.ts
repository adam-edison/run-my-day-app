import {
  isPassedBefore,
  type AppState,
  type ListedHandTest,
  type ResultsProgress,
  type TestInList,
} from '../hand-test.domain';
import { make, makeIcon, writeTestTitle } from './elements';
import { describeAge, describeTime } from './times';

const APP_LINES: Partial<Record<AppState, string>> = {
  starting: 'Its app is starting',
  updating: 'Its app is getting the newest changes from main',
  failed: 'Its app did not start. The work stream is fixing it',
  fixing: 'The work stream is fixing this test',
};

const PROGRESS_LINES: Partial<Record<ResultsProgress, string>> = {
  undelivered: 'Not delivered yet',
  undeliveredWhileBusy: 'Not delivered yet, its stream is busy',
};

const SUBMITTED_GROUPS: { title: string; progress: (ResultsProgress | undefined)[] }[] = [
  { title: 'Needs your answers', progress: ['answered'] },
  { title: 'Working', progress: ['working', 'undelivered', 'undeliveredWhileBusy'] },
  { title: 'Already submitted', progress: [undefined] },
];

export function showList(main: HTMLElement, tests: TestInList[]): void {
  const waiting = tests.filter(test => test.isWaiting);
  const submitted = tests.filter(test => !test.isWaiting);
  const nothing = make('p', { class: 'empty' }, 'Nothing waits for you.');
  const rows = waiting.length === 0 ? [nothing] : waiting.map(makeWaitingRow);
  const submittedGroups = SUBMITTED_GROUPS.flatMap(({ title, progress }) => {
    const listed = submitted.filter(test => progress.includes(test.progress));
    return listed.length === 0 ? [] : [makeGroup(title, listed.map(makeSubmittedRow))];
  });
  main.replaceChildren(makeHeader(), makeGroup('Waiting for you', rows), ...submittedGroups);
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

function makeWaitingRow(test: TestInList): HTMLElement {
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

  const progressLine = test.progress && PROGRESS_LINES[test.progress];
  const progressLines = progressLine === undefined ? [] : [make('span', {}, progressLine)];
  return makeRow(test, [line, ...progressLines]);
}

function makeRow(test: TestInList, lines: HTMLElement[]): HTMLElement {
  const { chatAddress, isWaiting, ticketNumber } = test;
  const stepsAddress = `#${ticketNumber}`;
  const title = make('b', {}, writeTestTitle(test));
  const stepsButton = {
    class: isWaiting ? 'main' : 'main plain',
    href: stepsAddress,
    'aria-label': `Test steps of #${ticketNumber}`,
  };
  const buttons = [make('a', stepsButton, 'Test steps')];

  if (chatAddress !== undefined) {
    const chatButton = {
      class: isWaiting ? 'main plain' : 'main',
      href: chatAddress,
      target: '_blank',
      rel: 'noopener',
      'aria-label': `Claude chat of #${ticketNumber}`,
    };
    buttons.push(make('a', chatButton, 'Claude chat', makeIcon('open', 16)));
  }

  const link = make('a', { class: 'test', href: stepsAddress }, title, ...lines);
  return make('div', { class: 'row' }, link, make('div', { class: 'choices' }, ...buttons));
}

function countCases({ cases }: ListedHandTest): string {
  const toTest = cases.filter(({ entry }) => !isPassedBefore(entry)).length;
  const noun = cases.length === 1 ? 'test case' : 'test cases';
  return toTest === cases.length
    ? `${cases.length} ${noun}`
    : `${toTest} of ${cases.length} ${noun} to test`;
}
