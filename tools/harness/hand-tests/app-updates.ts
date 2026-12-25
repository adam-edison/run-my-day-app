import { isAppCopyOpen } from '../app-copy';
import { runGit } from '../git-folder';
import type { Harness, HeldTicket } from '../harness.domain';
import { describeHarnessError } from '../harness.error';
import { openHeldApp } from '../open-app';
import { readPlaces } from '../place-store';
import { prepareHandTest } from '../prepare-hand-test';
import { listHeldTickets, withProgressStore } from '../progress-store';
import { findWorkFolder } from '../stream-clones';
import type { StreamPlace } from '../stream-place.domain';
import { HARNESS_FOLDER_VARIABLE, STREAM_TAG_VARIABLE } from '../stream-session.domain';
import { readStreams } from '../stream-sessions';
import { isStarted, type HandTestApp, type ListedHandTest } from './hand-test.domain';
import { writeProblemMessage } from './hand-test-message.domain';
import { listHandTests, readHandTest, saveApp } from './hand-test-store';
import { addStreamMessage } from './stream-messages';

const RETRY_MILLISECONDS = 600_000;

interface TestWork {
  held: HeldTicket;
  place: StreamPlace;
  folder: string;
  mayChange: boolean;
  environment: NodeJS.ProcessEnv;
}

export function forgetOpenApps(harness: Harness): void {
  withProgressStore(harness.databasePath, database =>
    listHandTests(database).forEach(({ ticketNumber }) =>
      saveApp(database, ticketNumber, { state: 'starting', triedAt: null })
    )
  );
}

export function listWaitingTickets(harness: Harness): number[] {
  const handTests = withProgressStore(harness.databasePath, listHandTests);
  return handTests.filter(test => test.isWaiting).map(test => test.ticketNumber);
}

export async function updateHandTest(harness: Harness, ticketNumber: number): Promise<void> {
  const handTest = findHandTest(harness, ticketNumber);
  const work = handTest === undefined ? undefined : await findWork(harness, handTest);

  if (handTest === undefined || work === undefined) {
    return;
  }

  const isPrepared = work.mayChange
    ? await hasNewestMain(harness, work, handTest.app)
    : handTest.app.refusedMain === null;

  if (!isPrepared) {
    return;
  }

  if (handTest.needsApp) {
    await keepAppOpen(harness, work);
  } else {
    changeApp(harness, ticketNumber, { state: 'ready', address: null });
  }
}

async function findWork(harness: Harness, handTest: ListedHandTest): Promise<TestWork | undefined> {
  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const held = heldTickets.find(ticket => ticket.ticketNumber === handTest.ticketNumber);
  const place = readPlaces(harness).find(({ stream }) => stream === held?.stream);

  if (held === undefined || place === undefined) {
    return undefined;
  }

  const streams = await readStreams(harness);
  const stream = streams.find(({ saved }) => saved.stream === held.stream);
  const isIdle = stream?.session?.pid !== undefined && !stream.session.isWorking;
  return {
    held,
    place,
    folder: await findWorkFolder(harness, held),
    mayChange: isIdle && !isStarted(handTest),
    environment: {
      ...process.env,
      [STREAM_TAG_VARIABLE]: stream?.saved.tag,
      [HARNESS_FOLDER_VARIABLE]: harness.repositoryFolder,
    },
  };
}

async function hasNewestMain(
  harness: Harness,
  { held, folder, environment }: TestWork,
  { refusedMain }: HandTestApp
): Promise<boolean> {
  const { ticketNumber } = held;
  await runGit(harness, folder, ['fetch', '--quiet', 'origin']);
  const newestMain = await runGit(harness, folder, ['rev-parse', 'origin/main']);
  const missing = await runGit(harness, folder, ['rev-list', '--count', 'HEAD..origin/main']);

  if (missing === '0') {
    return true;
  }

  if (refusedMain === newestMain) {
    return false;
  }

  changeApp(harness, ticketNumber, { state: 'updating' });

  try {
    await prepareHandTest(harness, folder, environment);
    changeApp(harness, ticketNumber, { refusedMain: null });
    return true;
  } catch (error) {
    const reason = describeHarnessError(error);
    changeApp(harness, ticketNumber, { state: 'fixing', refusedMain: newestMain });
    tellStream(harness, ticketNumber, reason);
    return false;
  }
}

async function keepAppOpen(harness: Harness, work: TestWork): Promise<void> {
  const { held, place, folder, mayChange } = work;
  const { ticketNumber } = held;
  const app = findHandTest(harness, ticketNumber)?.app;
  const commit = await runGit(harness, folder, ['rev-parse', 'HEAD']);
  const isOpen = await isAppCopyOpen(harness, place);

  if (app === undefined || isWaitingForRetry(app)) {
    return;
  }

  const isGoodEnough = app.commit === commit || (app.state === 'ready' && !mayChange);

  if (isOpen && isGoodEnough) {
    changeApp(harness, ticketNumber, { state: 'ready', triedAt: null });
    return;
  }

  await openNewestApp(harness, work, { app, commit });
}

async function openNewestApp(
  harness: Harness,
  { held, place }: TestWork,
  { app, commit }: { app: HandTestApp; commit: string }
): Promise<void> {
  const { ticketNumber } = held;
  const isKeptState = app.state === 'updating' || app.state === 'failed';
  const state = isKeptState ? app.state : 'starting';
  changeApp(harness, ticketNumber, { state, triedAt: new Date().toISOString() });

  try {
    const address = await openHeldApp(harness, held, place);
    changeApp(harness, ticketNumber, { state: 'ready', address, commit, triedAt: null });
  } catch (error) {
    const reason = describeHarnessError(error);
    changeApp(harness, ticketNumber, { state: 'failed' });

    if (app.state !== 'failed') {
      tellStream(harness, ticketNumber, reason);
    }
  }
}

function isWaitingForRetry({ state, triedAt }: HandTestApp): boolean {
  return (
    state === 'failed' && triedAt !== null && Date.now() - Date.parse(triedAt) < RETRY_MILLISECONDS
  );
}

function findHandTest(harness: Harness, ticketNumber: number): ListedHandTest | undefined {
  return withProgressStore(harness.databasePath, database => readHandTest(database, ticketNumber));
}

function changeApp(harness: Harness, ticketNumber: number, changes: Partial<HandTestApp>): void {
  withProgressStore(harness.databasePath, database => saveApp(database, ticketNumber, changes));
}

function tellStream(harness: Harness, ticketNumber: number, reason: string): void {
  withProgressStore(harness.databasePath, database =>
    addStreamMessage(database, ticketNumber, writeProblemMessage(ticketNumber, reason))
  );
}
