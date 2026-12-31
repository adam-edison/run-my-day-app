import type { PageList } from '../hand-test.domain';
import { loadJson, type OpenTest } from './entries';
import { hasReleasedQuestion, showList, showListProblem } from './list-view';
import { OpenTestView, showTestProblem } from './test-view';

const REFRESH_TIME = 5000;
const MINUTE = 60_000;

const main = document.querySelector('main') ?? document.body;
const dialog = document.querySelector('dialog');
let openView: OpenTestView | undefined;
let shownList: string | undefined;
let newestRequest = 0;
let answeredRequest = 0;
const leftViews = new Set<OpenTestView>();

dialog?.addEventListener('click', () => dialog.close());
addEventListener('hashchange', () => void openPage());
addEventListener('pagehide', () => void openView?.save().catch(() => {}));
document.addEventListener('visibilitychange', () => void refresh());
setInterval(() => void refresh(), REFRESH_TIME);
await openPage();

async function openPage(): Promise<void> {
  if (openView !== undefined) {
    leftViews.add(openView);
  }

  openView = undefined;
  shownList = undefined;
  main.style.minHeight = '';
  await saveLeftViews();

  if (isTestOpen()) {
    await openTest();
  } else {
    await refreshList();
  }

  scrollTo(0, 0);
}

async function openTest(): Promise<void> {
  const { hash } = location;

  try {
    const test = await loadJson<OpenTest>(`/api/tests/${hash.slice(1)}`);

    if (location.hash === hash && openView === undefined) {
      openView = new OpenTestView(main, test);
      document.title = `Hand test #${test.ticketNumber}`;
    }
  } catch (error) {
    showTestProblem(main, String((error as Error).message));
  }
}

async function refresh(): Promise<void> {
  if (document.hidden) {
    return;
  }

  await saveLeftViews();

  if (openView !== undefined) {
    await openView.refresh().catch(() => {});
  } else if (isTestOpen()) {
    await openTest();
  } else {
    await refreshList();
  }
}

function isTestOpen(): boolean {
  return /^#\d+$/.test(location.hash);
}

async function saveLeftViews(): Promise<void> {
  const saves = [...leftViews].map(view =>
    view.save().then(
      () => leftViews.delete(view),
      () => false
    )
  );
  await Promise.all(saves);
}

async function refreshList(): Promise<void> {
  newestRequest += 1;
  const request = newestRequest;
  try {
    const pageList = await loadJson<PageList>('/api/tests');
    const list = JSON.stringify([pageList, Math.floor(Date.now() / MINUTE)]);

    if (request < answeredRequest) {
      return;
    }

    answeredRequest = request;

    if (!isTestOpen() && (list !== shownList || hasReleasedQuestion())) {
      const focused = document.activeElement?.getAttribute('href');
      shownList = list;
      document.title = 'Hand tests';
      showList(main, pageList, refreshList);
      main.querySelector<HTMLElement>(`a[href="${focused}"]`)?.focus();
    }
  } catch (error) {
    shownList = undefined;
    showListProblem(main, String((error as Error).message));
  }
}
