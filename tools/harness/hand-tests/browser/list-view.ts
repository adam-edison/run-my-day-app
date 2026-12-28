import {
  isPassedBefore,
  isReadyToTest,
  type AppState,
  type ListedHandTest,
  type PageList,
  type PullRequestInList,
  type QuestionInList,
  type ResultsProgress,
  type TestInList,
} from '../hand-test.domain';
import { keepChildren, make, makeIcon, makeProblem, writeTestTitle } from './elements';
import { QuestionView } from './question-view';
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

const WORKING = 'Working';
const SUBMITTED_GROUPS: { title: string; progress: (ResultsProgress | undefined)[] }[] = [
  { title: 'Needs your answers', progress: ['answered'] },
  { title: WORKING, progress: ['working', 'undelivered', 'undeliveredWhileBusy'] },
  { title: 'Already submitted', progress: [undefined] },
];

const questionViews = new Map<number, QuestionView>();
let newestList: PageList | undefined;

export function showList(
  main: HTMLElement,
  pageList: PageList,
  refresh: () => Promise<void>
): void {
  newestList = pageList;

  if (pageList.streamProblem === undefined) {
    updateQuestions(pageList.questions, () => followAnswer(main, refresh));
  }

  arrangeList(main, pageList);
}

export function showListProblem(main: HTMLElement, message: string): void {
  keepChildren(main, [
    makeHeader(),
    makeProblem(message),
    ...main.querySelectorAll<HTMLElement>('.list'),
  ]);
}

async function followAnswer(main: HTMLElement, refresh: () => Promise<void>): Promise<void> {
  if (newestList !== undefined && main.querySelector('.list') !== null) {
    arrangeList(main, newestList);
  }

  await refresh();
}

function arrangeList(main: HTMLElement, { pullRequests, tests, streamProblem }: PageList): void {
  const { activeElement } = document;
  const waiting = tests.filter(isReadyToTest);
  const others = tests.filter(
    test => !isReadyToTest(test) && !questionViews.has(test.ticketNumber)
  );
  const unready = others.filter(test => test.isWaiting);
  const submitted = others.filter(test => !test.isWaiting);
  const nothing = make('p', { class: 'empty' }, 'Nothing waits for you.');
  const questionRows = listQuestionRows(view => view.isOpen);
  const answeredRows = listQuestionRows(view => !view.isOpen);
  const isNothingWaiting =
    pullRequests.length === 0 && questionRows.length === 0 && waiting.length === 0;
  const waitingGroups = [
    { title: 'Waiting for your approval', rows: pullRequests.map(makePullRequestRow) },
    { title: 'Questions', rows: questionRows },
    {
      title: 'Waiting for you',
      rows: isNothingWaiting ? [nothing] : waiting.map(makeWaitingRow),
    },
  ];
  const submittedGroups = SUBMITTED_GROUPS.map(({ title, progress }) => {
    const listed = submitted.filter(test => progress.includes(test.progress));
    const workingRows = title === WORKING ? [...answeredRows, ...unready.map(makeWaitingRow)] : [];
    return { title, rows: [...workingRows, ...listed.map(makeSubmittedRow)] };
  });
  const groups = [...waitingGroups, ...submittedGroups].filter(({ rows }) => rows.length > 0);
  const sections = groups.map(({ title, rows }) => {
    const section =
      main.querySelector<HTMLElement>(`.list[aria-label="${title}"]`) ??
      make('section', { class: 'list', 'aria-label': title });
    keepChildren(section, [make('h2', { class: 'group' }, title), ...rows]);
    return section;
  });
  const problems = streamProblem === undefined ? [] : [makeProblem(streamProblem)];
  keepChildren(main, [makeHeader(), ...problems, ...sections]);

  if (activeElement instanceof HTMLTextAreaElement && activeElement !== document.activeElement) {
    activeElement.focus();
  }
}

function makeHeader(): HTMLElement {
  return make('header', { class: 'top' }, make('h1', {}, 'Hand tests'));
}

function updateQuestions(questions: QuestionInList[], follow: () => Promise<void>): void {
  questions.forEach(question => {
    const { ticketNumber } = question;
    const view = questionViews.get(ticketNumber) ?? new QuestionView(ticketNumber, follow);
    questionViews.set(ticketNumber, view);
    view.update(question);
  });
  questionViews.forEach((view, ticketNumber) => {
    if (questions.some(question => question.ticketNumber === ticketNumber)) {
      return;
    }

    if (view.hasText) {
      view.pause();
    } else {
      questionViews.delete(ticketNumber);
    }
  });
}

function listQuestionRows(isWanted: (view: QuestionView) => boolean): HTMLElement[] {
  const inOrder = [...questionViews].sort(([first], [second]) => first - second);
  return inOrder.filter(([, view]) => isWanted(view)).map(([, view]) => view.element);
}

function makeWaitingRow(test: TestInList): HTMLElement {
  const revised = `Steps revised ${describeTime(test.revisedAt)} (${describeAge(test.revisedAt)})`;
  const appLine = isReadyToTest(test) ? undefined : APP_LINES[test.app.state];
  const lines = [countCases(test), appLine ?? revised];
  return makeRow(
    test,
    lines.map(line => make('span', {}, line))
  );
}

function makePullRequestRow(pull: PullRequestInList): HTMLElement {
  const { ticketNumber, number, address, test } = pull;
  const newTab = { href: address, target: '_blank', rel: 'noopener' };
  const pullButton = {
    class: 'main',
    ...newTab,
    'aria-label': `Go to PR #${number} of #${ticketNumber}`,
  };
  const title = make('b', {}, writeTestTitle(pull));
  const line = make('span', {}, `Pull request #${number}`);
  const testLines = test === undefined ? [] : [describeSubmission(test)];
  const testButtons = test === undefined ? [] : [makeStepsButton(test)];
  const button = make('a', pullButton, 'Go to PR', makeIcon('open', 16));
  const link = make('a', { class: 'test', ...newTab }, title, line, ...testLines);
  const choices = make('div', { class: 'choices' }, ...testButtons, button);
  return make('div', { class: 'row' }, link, choices);
}

function makeSubmittedRow(test: TestInList): HTMLElement {
  const progressLine = test.progress && PROGRESS_LINES[test.progress];
  const progressLines = progressLine === undefined ? [] : [make('span', {}, progressLine)];
  return makeRow(test, [describeSubmission(test), ...progressLines]);
}

function describeSubmission({ submission }: TestInList): HTMLElement {
  if (submission === undefined) {
    return make('span', {}, 'Every test case passed before');
  }

  const { submittedAt, passed, failed, unchecked } = submission;
  const line = make('span', {}, `Submitted ${describeTime(submittedAt)} · ${passed} passed`);

  if (failed > 0) {
    line.append(', ', make('i', { class: 'bad' }, `${failed} failed`));
  }

  if (unchecked > 0) {
    line.append(`, ${unchecked} not checked`);
  }

  return line;
}

function makeRow(test: TestInList, lines: HTMLElement[]): HTMLElement {
  const { chatAddress, ticketNumber } = test;
  const stepsAddress = `#${ticketNumber}`;
  const title = make('b', {}, writeTestTitle(test));
  const buttons = [makeStepsButton(test)];

  if (chatAddress !== undefined) {
    const chatButton = {
      class: isReadyToTest(test) ? 'main plain' : 'main',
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

function makeStepsButton(test: TestInList): HTMLAnchorElement {
  const { ticketNumber } = test;
  const attributes = {
    class: isReadyToTest(test) ? 'main' : 'main plain',
    href: `#${ticketNumber}`,
    'aria-label': `Test steps of #${ticketNumber}`,
  };
  return make('a', attributes, 'Test steps');
}

function countCases({ cases }: ListedHandTest): string {
  const toTest = cases.filter(({ entry }) => !isPassedBefore(entry)).length;
  const noun = cases.length === 1 ? 'test case' : 'test cases';
  return toTest === cases.length
    ? `${cases.length} ${noun}`
    : `${toTest} of ${cases.length} ${noun} to test`;
}
