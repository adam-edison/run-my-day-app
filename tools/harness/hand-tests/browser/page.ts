import { loadJson, type OpenTest } from './entries';
import { showList, showListProblem } from './list-view';
import { OpenTestView, showTestProblem } from './test-view';

const REFRESH_TIME = 5000;
const MINUTE = 60_000;

const main = document.querySelector('main') ?? document.body;
const dialog = document.querySelector('dialog');
let openView: OpenTestView | undefined;
let shownList: string | undefined;

dialog?.addEventListener('click', () => dialog.close());
addEventListener('hashchange', () => void openPage());
document.addEventListener('visibilitychange', () => void refresh());
setInterval(() => void refresh(), REFRESH_TIME);
await openPage();

async function openPage(): Promise<void> {
  const { hash } = location;
  openView = undefined;
  shownList = undefined;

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

  if (openView !== undefined) {
    await openView.refresh().catch(() => {});
  } else if (!/^#\d+$/.test(location.hash)) {
    await refreshList();
  }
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
