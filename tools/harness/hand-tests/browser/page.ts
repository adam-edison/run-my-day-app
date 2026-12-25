import { loadJson, type OpenTest } from './entries';
import { showList, showListProblem } from './list-view';
import { OpenTestView, showTestProblem } from './test-view';

const REFRESH_TIME = 5000;
const MINUTE = 60_000;

const main = document.querySelector('main') ?? document.body;
const dialog = document.querySelector('dialog');
let openView: OpenTestView | undefined;
let shownList: string | undefined;
const leftViews = new Set<OpenTestView>();

dialog?.addEventListener('click', () => dialog.close());
addEventListener('hashchange', () => void openPage());
addEventListener('pagehide', () => void openView?.save().catch(() => {}));
document.addEventListener('visibilitychange', () => void refresh());
setInterval(() => void refresh(), REFRESH_TIME);
await openPage();

async function openPage(): Promise<void> {
  const { hash } = location;

  if (openView !== undefined) {
    leftViews.add(openView);
  }

  openView = undefined;
  shownList = undefined;
  await saveLeftViews();

  if (!/^#\d+$/.test(hash)) {
    await refreshList();
    scrollTo(0, 0);
    return;
  }

  try {
    const test = await loadJson<OpenTest>(`/api/tests/${hash.slice(1)}`);

    if (location.hash === hash) {
      openView = new OpenTestView(main, test);
      document.title = `Hand test #${test.ticketNumber}`;
    }
  } catch (error) {
    showTestProblem(main, String((error as Error).message));
  }

  scrollTo(0, 0);
}

async function refresh(): Promise<void> {
  if (document.hidden) {
    return;
  }

  await saveLeftViews();

  if (openView !== undefined) {
    await openView.refresh().catch(() => {});
  } else if (!/^#\d+$/.test(location.hash)) {
    await refreshList();
  }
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
  try {
    const tests = await loadJson<OpenTest[]>('/api/tests');
    const list = JSON.stringify([tests, Math.floor(Date.now() / MINUTE)]);

    if (!/^#\d+$/.test(location.hash) && list !== shownList) {
      const focused = document.activeElement?.getAttribute('href');
      shownList = list;
      document.title = 'Hand tests';
      showList(main, tests);
      main.querySelector<HTMLElement>(`a[href="${focused}"]`)?.focus();
    }
  } catch (error) {
    shownList = undefined;
    showListProblem(main, String((error as Error).message));
  }
}
