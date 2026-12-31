import {
  isPassedBefore,
  isReadyToTest,
  type AppState,
  type ListedHandTest,
  type PageList,
  type QuestionInList,
  type ResultsProgress,
  type TestInList,
} from '../hand-test.domain';
import { keepChildren, make, makeIcon, makeProblem, showGroup, writeTestTitle } from './elements';
import { describeSubmission, makePullRequestRow, makeStepsButton } from './pull-request-row';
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
const heldViews = new Set<QuestionView>();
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

export function hasReleasedQuestion(): boolean {
  return [...heldViews].some(view => !view.isInUse);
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
  const field = activeElement instanceof HTMLTextAreaElement ? activeElement : undefined;
  const topBefore = field?.getBoundingClientRect().top ?? 0;
  const waiting = tests.filter(isReadyToTest);
  const others = tests.filter(
    test => !isReadyToTest(test) && !questionViews.has(test.ticketNumber)
  );
  const unready = others.filter(test => test.isWaiting);
  const submitted = others.filter(test => !test.isWaiting);
  const readyPulls = pullRequests.filter(({ readiness }) => readiness === 'ready');
  const unreadyPulls = pullRequests.filter(({ readiness }) => readiness !== 'ready');
  const nothing = make('p', { class: 'empty' }, 'Nothing waits for you.');
  const questionRows = listQuestionRows(view => view.hasQuestion);
  const replyRows = listQuestionRows(view => view.isOpen && !view.hasQuestion);
  const answeredRows = listQuestionRows(view => !view.isOpen);
  const isNothingWaiting = [readyPulls, questionRows, replyRows, waiting].every(
    rows => rows.length === 0
  );
  const waitingGroups = [
    { title: 'Waiting for your approval', rows: readyPulls.map(makePullRequestRow) },
    { title: 'Questions', rows: questionRows },
    { title: 'Replies', rows: replyRows },
    {
      title: 'Waiting for you',
      rows: isNothingWaiting ? [nothing] : waiting.map(makeWaitingRow),
    },
  ];
  const submittedGroups = SUBMITTED_GROUPS.map(({ title, progress }) => {
    const listed = submitted.filter(test => progress.includes(test.progress));
    const workingRows =
      title === WORKING
        ? [...unreadyPulls.map(makePullRequestRow), ...answeredRows, ...unready.map(makeWaitingRow)]
        : [];
    return { title, rows: [...workingRows, ...listed.map(makeSubmittedRow)] };
  });
  const groups = [...waitingGroups, ...submittedGroups].filter(({ rows }) => rows.length > 0);
  const sections = groups.map(({ title, rows }) => showGroup(main, title, rows));
  const problems = streamProblem === undefined ? [] : [makeProblem(streamProblem)];
  keepChildren(main, [makeHeader(), ...problems, ...sections]);

  main.style.minHeight = '';

  if (field?.isConnected === true) {
    field.focus({ preventScroll: true });
    keepInPlace(main, field, topBefore);
  }
}

function keepInPlace(main: HTMLElement, field: HTMLElement, top: number): void {
  scrollBy(0, field.getBoundingClientRect().top - top);
  const missingHeight = field.getBoundingClientRect().top - top;

  if (missingHeight > 0) {
    main.style.minHeight = `${main.offsetHeight + missingHeight}px`;
    scrollBy(0, missingHeight);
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
    const isListed = questions.some(question => question.ticketNumber === ticketNumber);

    if (!isListed && !view.isInUse) {
      questionViews.delete(ticketNumber);
    }
  });
  heldViews.clear();
  [...questionViews.values()].filter(view => view.isInUse).forEach(view => heldViews.add(view));
}

function listQuestionRows(isWanted: (view: QuestionView) => boolean): HTMLElement[] {
  return [...questionViews]
    .filter(([, view]) => isWanted(view))
    .sort(
      ([firstNumber, first], [secondNumber, second]) =>
        first.askedAt.localeCompare(second.askedAt) || firstNumber - secondNumber
    )
    .map(([, view]) => view.element);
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

function makeSubmittedRow(test: TestInList): HTMLElement {
  const progressLine = test.progress && PROGRESS_LINES[test.progress];
  const progressLines = progressLine === undefined ? [] : [make('span', {}, progressLine)];
  return makeRow(test, [describeSubmission(test), ...progressLines]);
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

function countCases({ cases }: ListedHandTest): string {
  const toTest = cases.filter(({ entry }) => !isPassedBefore(entry)).length;
  const noun = cases.length === 1 ? 'test case' : 'test cases';
  return toTest === cases.length
    ? `${cases.length} ${noun}`
    : `${toTest} of ${cases.length} ${noun} to test`;
}
