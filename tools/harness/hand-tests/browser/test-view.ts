import { isPassedBefore, isStarted, type AppState } from '../hand-test.domain';
import { makeCase, makeStep, type TestView } from './case-view';
import { make, makeButton, makeIcon, makeProblem, writeTestTitle } from './elements';
import { loadJson, saveUnsavedEntries, submitResults, type OpenTest } from './entries';
import { describeAge, describeTime } from './times';

const APP_LINES: Record<Exclude<AppState, 'ready'>, string> = {
  starting: 'The app is starting.',
  updating: 'The app is getting the newest changes from main.',
  failed: 'The app did not start. The work stream is fixing it.',
  fixing: 'The work stream is fixing this test.',
};

export class OpenTestView implements TestView {
  private readonly count = make('span', { role: 'status' });
  private readonly appArea = make('div', { class: 'app' });
  private readonly submit = makeButton({ class: 'main' }, ['Submit results'], () => {
    this.sendResults();
  });

  constructor(
    main: HTMLElement,
    readonly test: OpenTest
  ) {
    const setup = makeSetup(test, this.appArea);
    const firstToTest = test.cases.find(({ entry }) => !isPassedBefore(entry)) ?? test.cases[0];
    main.replaceChildren(
      makeHeader(test),
      makeRevised(test),
      ...test.cases.map(listed => makeCase(this, listed, listed === firstToTest ? setup : [])),
      make('footer', { class: 'foot' }, this.count, this.submit)
    );
    showApp(this.appArea, test);
    this.showCount();
  }

  showCount(): void {
    const { cases, isWaiting } = this.test;
    const hasNew = isStarted(this.test);
    const checked = cases.filter(({ entry }) => entry.result !== null).length;
    this.count.className = '';
    this.count.textContent =
      hasNew || isWaiting ? `${checked} of ${cases.length} checked` : 'Sent to the work stream';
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
      () => leaveTest(this.test),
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
  main.replaceChildren(makeHeader(undefined), makeProblem(message));
}

function leaveTest({ ticketNumber }: OpenTest): void {
  if (location.hash === `#${ticketNumber}`) {
    location.hash = '';
  }
}

function makeHeader(test: OpenTest | undefined): HTMLElement {
  const back = make('a', { class: 'back', href: '#', 'aria-label': 'All hand tests' });
  const crumb = make('span', { class: 'crumb' }, 'Hand tests');
  const title = make('h1', {}, test === undefined ? 'Hand test' : writeTestTitle(test));
  back.append(makeIcon('back', 20));
  return make('header', { class: 'top' }, back, make('div', {}, crumb, title));
}

function makeRevised({ revisedAt }: OpenTest): HTMLElement {
  const revised = `Steps revised ${describeTime(revisedAt)} (${describeAge(revisedAt)})`;
  return make('p', { class: 'revised' }, revised);
}

function makeSetup({ needsApp, setup }: OpenTest, appArea: HTMLElement): HTMLElement[] {
  const openApp = make('li', {}, 'Open the app in a new browser tab.', appArea);
  return [...(needsApp ? [openApp] : []), ...setup.map(makeStep)];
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
