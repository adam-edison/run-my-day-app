import { isStarted } from '../hand-test.domain';
import { loadJson, type OpenTest } from './entries';
import { OpenTestView, showTestProblem } from './test-view';

const REFRESH_TIME = 5000;
const NO_TEST = 'Open a hand test with its link in the Claude chat of its ticket.';

const main = document.querySelector('main') ?? document.body;
const dialog = document.querySelector('dialog');
let openView: OpenTestView | undefined;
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
  await saveLeftViews();
  await openTest();
  scrollTo(0, 0);
}

async function openTest(): Promise<void> {
  const { hash } = location;

  if (!/^#\d+$/.test(hash)) {
    showTestProblem(main, NO_TEST);
    return;
  }

  try {
    const test = await loadJson<OpenTest>(`/api/tests/${hash.slice(1)}`);

    if (location.hash === hash && openView === undefined) {
      showTest(test);
    }
  } catch (error) {
    showTestProblem(main, String((error as Error).message));
  }
}

function showTest(test: OpenTest): void {
  openView = new OpenTestView(main, test);
  document.title = `Hand test #${test.ticketNumber}`;
}

async function refresh(): Promise<void> {
  if (document.hidden) {
    return;
  }

  await saveLeftViews();

  if (openView === undefined) {
    await openTest();
    return;
  }

  const view = openView;
  const newest = await view.refresh().catch(() => undefined);
  const isSent = !view.test.isWaiting && !isStarted(view.test);

  if (newest?.isWaiting === true && isSent && openView === view) {
    showTest(newest);
    scrollTo(0, 0);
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
