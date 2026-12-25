import type { AppState } from '../hand-test.domain';
import { makeCase, type TestView } from './case-view';
import { formatText, make, makeButton, makeIcon, writeTestTitle } from './elements';
import {
  hasNewContent,
  isPassedBefore,
  loadJson,
  saveUnsavedEntries,
  submitResults,
  type OpenTest,
} from './entries';
import { describeAge, describeTime } from './times';

const NEW_TAB = [
  'Use a new browser tab.',
  'An old tab can keep a setting from another test, such as Offline.',
].join(' ');
const APP_LINES: Record<Exclude<AppState, 'ready'>, string> = {
  starting: 'The app is starting.',
  updating: 'The app is getting the newest changes from main.',
  failed: 'The app did not start. The work stream is fixing it.',
  fixing: 'The work stream is fixing this test.',
};

export class OpenTestView implements TestView {
  private readonly count = make('span', { role: 'status' });
  private readonly appArea = make('div');
  private readonly submit = makeButton({ class: 'main' }, ['Submit results'], () => {
    this.sendResults();
  });

  constructor(
    main: HTMLElement,
    readonly test: OpenTest
  ) {
    main.replaceChildren(
      makeHeader(test),
      makeStart(test, this.appArea),
      ...test.cases.map(listed => makeCase(this, listed)),
      make('footer', { class: 'foot' }, this.count, this.submit)
    );
    showApp(this.appArea, test);
    this.showCount();
  }

  showCount(): void {
    const { cases, isWaiting } = this.test;
    const hasNew = cases.some(hasNewContent);
    const toTest = cases.filter(listed => !isPassedBefore(listed));
    const checked = toTest.filter(({ entry }) => entry.result !== null).length;
    this.count.className = '';
    this.count.textContent =
      hasNew || isWaiting ? `${checked} of ${toTest.length} checked` : 'Sent to the work stream';
    this.submit.disabled = !hasNew;
  }

  follow(change: Promise<void>): void {
    this.showCount();
    void change.then(
      () => this.showCount(),
      (error: Error) => this.showProblem(`Not saved. ${error.message}`)
    );
  }

  save(): Promise<void> {
    return saveUnsavedEntries(this.test);
  }

  async refresh(): Promise<void> {
    const { cases, ticketNumber } = this.test;

    if (cases.some(listed => listed.unsaved !== undefined && listed.saving === undefined)) {
      this.follow(saveUnsavedEntries(this.test));
    }

    const newest = await loadJson<OpenTest>(`/api/tests/${ticketNumber}`);
    showApp(this.appArea, newest);
  }

  private sendResults(): void {
    this.submit.disabled = true;
    void submitResults(this.test).then(
      () => this.showCount(),
      (error: Error) => this.showProblem(`Not sent. ${error.message}`)
    );
  }

  private showProblem(message: string): void {
    this.showCount();
    this.count.className = 'bad';
    this.count.textContent = message;
  }
}

export function showTestProblem(main: HTMLElement, message: string): void {
  const line = make('p', { class: 'empty', role: 'alert' }, message);
  main.replaceChildren(makeHeader(undefined), line);
}

function makeHeader(test: OpenTest | undefined): HTMLElement {
  const back = make('a', { class: 'back', href: '#', 'aria-label': 'All hand tests' });
  const crumb = make('span', { class: 'crumb' }, 'Hand tests');
  const title = make('h1', {}, test === undefined ? 'Not found' : writeTestTitle(test));
  back.append(makeIcon('back', 20));
  return make('header', { class: 'top' }, back, make('div', {}, crumb, title));
}

function makeStart(
  { revisedAt, needsApp, preconditions }: OpenTest,
  appArea: HTMLElement
): HTMLElement {
  const revised = `Steps revised ${describeTime(revisedAt)} (${describeAge(revisedAt)})`;
  const lines = [
    make('p', { class: 'soft' }, revised),
    ...(needsApp ? [make('p', {}, NEW_TAB)] : []),
    ...preconditions.split('\n').map(line => make('p', {}, ...formatText(line))),
  ];
  return make('div', { class: 'before' }, ...lines, ...(needsApp ? [appArea] : []));
}

function showApp(appArea: HTMLElement, { ticketNumber, app, isWaiting }: OpenTest): void {
  const state = `${app.state} ${app.address} ${isWaiting}`;

  if (appArea.dataset.state === state) {
    return;
  }

  appArea.dataset.state = state;
  const text = `Open the app of #${ticketNumber}`;

  if (app.state === 'ready' && app.address !== null) {
    const link = { class: 'main', href: app.address, target: '_blank', rel: 'noopener' };
    appArea.replaceChildren(make('a', link, text, makeIcon('open', 16)));
    return;
  }

  const line = isWaiting && app.state !== 'ready' ? [make('p', {}, APP_LINES[app.state])] : [];
  const button = make('button', { class: 'main', type: 'button', disabled: '' }, text);
  appArea.replaceChildren(...line, button);
}
