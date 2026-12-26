import { isAppCopyOpen } from '../app-copy';
import { runGit } from '../git-folder';
import type { Harness, HeldTicket } from '../harness.domain';
import { readFinishedTicket } from '../finished-tickets';
import { describeHarnessError } from '../harness.error';
import { openHeldApp } from '../open-app';
import { readPlaces } from '../place-store';
import { prepareHandTest } from '../prepare-hand-test';
import { inTransaction, listHeldTickets, withProgressStore } from '../progress-store';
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
    inTransaction(database, () =>
      listHandTests(database).forEach(({ ticketNumber, app }) => {
        const state = app.refusedMain === null ? 'starting' : 'fixing';
        saveApp(database, ticketNumber, { state, triedAt: null });
      })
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
  const finished = withProgressStore(harness.databasePath, database =>
    readFinishedTicket(database, handTest.ticketNumber)
  );

  if (held === undefined || place === undefined || finished !== undefined) {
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
  { refusedMain, commit }: HandTestApp
): Promise<boolean> {
  const { ticketNumber } = held;
  await runGit(harness, folder, ['fetch', '--quiet', 'origin']);
  const newestMain = await runGit(harness, folder, ['rev-parse', 'origin/main']);

  if (refusedMain === newestMain) {
    return false;
  }

  if (await isPushedWithMain(harness, folder)) {
    return true;
  }

  changeApp(harness, ticketNumber, { state: 'updating' });

  try {
    await prepareHandTest(harness, folder, environment);
  } catch (error) {
    changeApp(harness, ticketNumber, { state: 'fixing', refusedMain: newestMain });
    tellStream(harness, ticketNumber, describeHarnessError(error));
    return false;
  }

  const keepsOpenApp = hasStarted(harness, ticketNumber) && commit !== null;
  const state = keepsOpenApp ? 'ready' : 'starting';
  changeApp(harness, ticketNumber, { state, refusedMain: null, triedAt: null });
  return true;
}

async function isPushedWithMain(harness: Harness, folder: string): Promise<boolean> {
  const missing = await runGit(harness, folder, ['rev-list', '--count', 'HEAD..origin/main']);
  const branch = await runGit(harness, folder, ['branch', '--show-current']);
  const pushedArgs = ['for-each-ref', '--format=%(objectname)', `refs/remotes/origin/${branch}`];
  const pushedCommit = await runGit(harness, folder, pushedArgs);
  const commit = await runGit(harness, folder, ['rev-parse', 'HEAD']);
  return missing === '0' && pushedCommit === commit;
}

async function keepAppOpen(harness: Harness, work: TestWork): Promise<void> {
  const { ticketNumber } = work.held;
  const app = findHandTest(harness, ticketNumber)?.app;

  if (app === undefined || isWaitingForRetry(app)) {
    return;
  }

  try {
    const isCurrent = await isCurrentAppOpen(harness, work, app);
    const changes = isCurrent ? {} : await openNewestApp(harness, work, app);
    changeApp(harness, ticketNumber, { ...changes, state: 'ready', triedAt: null });
  } catch (error) {
    const triedAt = new Date().toISOString();
    changeApp(harness, ticketNumber, { state: 'failed', triedAt });

    if (app.state !== 'failed') {
      tellStream(harness, ticketNumber, describeHarnessError(error));
    }
  }
}

async function isCurrentAppOpen(
  harness: Harness,
  { held, place, folder, mayChange }: TestWork,
  { state, commit }: HandTestApp
): Promise<boolean> {
  const newestCommit = await runGit(harness, folder, ['rev-parse', 'HEAD']);
  const mayReplace = mayChange && !hasStarted(harness, held.ticketNumber);
  const isGoodEnough = commit === newestCommit || (state === 'ready' && !mayReplace);
  return isGoodEnough && (await isAppCopyOpen(harness, place));
}

async function openNewestApp(
  harness: Harness,
  { held, place, folder }: TestWork,
  { state }: HandTestApp
): Promise<Partial<HandTestApp>> {
  const commit = await runGit(harness, folder, ['rev-parse', 'HEAD']);

  if (state !== 'failed') {
    changeApp(harness, held.ticketNumber, { state: 'starting' });
  }

  const address = await openHeldApp(harness, held, place);
  return { address, commit };
}

function isWaitingForRetry({ state, triedAt }: HandTestApp): boolean {
  return (
    state === 'failed' && triedAt !== null && Date.now() - Date.parse(triedAt) < RETRY_MILLISECONDS
  );
}

function findHandTest(harness: Harness, ticketNumber: number): ListedHandTest | undefined {
  return withProgressStore(harness.databasePath, database => readHandTest(database, ticketNumber));
}

function hasStarted(harness: Harness, ticketNumber: number): boolean {
  const handTest = findHandTest(harness, ticketNumber);
  return handTest !== undefined && isStarted(handTest);
}

function changeApp(harness: Harness, ticketNumber: number, changes: Partial<HandTestApp>): void {
  withProgressStore(harness.databasePath, database =>
    inTransaction(database, () => saveApp(database, ticketNumber, changes))
  );
}

function tellStream(harness: Harness, ticketNumber: number, reason: string): void {
  withProgressStore(harness.databasePath, database =>
    addStreamMessage(database, ticketNumber, writeProblemMessage(ticketNumber, reason))
  );
}
