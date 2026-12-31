import type { CaseEntry, ListedCase, ListedHandTest } from '../hand-test.domain';

const NO_ANSWER = 'The harness does not answer.';
const LONGEST_KEPT_BODY = 20_000;

type EntryChange = Partial<Pick<CaseEntry, 'result' | 'notes'>>;

export interface OpenCase extends ListedCase {
  unsaved?: EntryChange | undefined;
  saving?: Promise<void> | undefined;
}

export interface OpenTest extends ListedHandTest {
  cases: OpenCase[];
}

export async function loadJson<Data>(path: string): Promise<Data> {
  return send<Data>('GET', path);
}

export function changeEntry(listed: OpenCase, change: EntryChange): void {
  Object.assign(listed.entry, change, { isSent: false });
  listed.unsaved = { ...listed.unsaved, ...change };
}

export function saveEntry(test: OpenTest, listed: OpenCase): Promise<void> {
  listed.saving ??= saveWhileChanged(test, listed).finally(() => {
    listed.saving = undefined;
  });
  return listed.saving;
}

export async function saveUnsavedEntries(test: OpenTest): Promise<void> {
  const unsaved = test.cases.filter(
    listed => listed.unsaved !== undefined || listed.saving !== undefined
  );
  await Promise.all(unsaved.map(listed => saveEntry(test, listed)));
}

export async function addScreenshot(test: OpenTest, listed: OpenCase, file: File): Promise<string> {
  const { fileName } = await send<{ fileName: string }>(
    'POST',
    `${toCasePath(test, listed)}/screenshots`,
    file
  );
  listed.entry.isSent = false;
  listed.entry.screenshots.push(fileName);
  return fileName;
}

export async function removeScreenshot({ entry }: OpenCase, fileName: string): Promise<void> {
  await send('DELETE', `/screenshots/${fileName}`);
  entry.isSent = false;
  entry.screenshots = entry.screenshots.filter(listed => listed !== fileName);
}

export async function submitResults(test: OpenTest): Promise<void> {
  await saveUnsavedEntries(test);
  const body = JSON.stringify({ revision: test.revision });
  await send('POST', `/api/tests/${test.ticketNumber}/submission`, body);
  const now = new Date().toISOString();
  test.isWaiting = false;
  test.cases.forEach(({ entry }) => {
    entry.isSent = true;
    entry.passedAt = entry.result === 'passed' ? (entry.passedAt ?? now) : null;
  });
}

export async function sendAnswer(
  ticketNumber: number,
  question: string,
  text: string
): Promise<void> {
  const body = JSON.stringify({ question, text });
  await send('POST', `/api/questions/${ticketNumber}/answer`, body);
}

export async function markRepliesRead(ticketNumber: number, readUntil: string): Promise<void> {
  await send('POST', `/api/questions/${ticketNumber}/read`, JSON.stringify({ readUntil }));
}

async function saveWhileChanged(test: OpenTest, listed: OpenCase): Promise<void> {
  while (listed.unsaved !== undefined) {
    const change: EntryChange = listed.unsaved;
    listed.unsaved = undefined;

    try {
      await send('PUT', toCasePath(test, listed), JSON.stringify(change));
    } catch (error) {
      keepUnsaved(listed, change);
      throw error;
    }
  }
}

function keepUnsaved(listed: OpenCase, change: EntryChange): void {
  listed.unsaved = { ...change, ...listed.unsaved };
}

async function send<Data>(method: string, path: string, body?: string | File): Promise<Data> {
  const keepalive = typeof body === 'string' && body.length < LONGEST_KEPT_BODY;
  const response = await fetch(path, { method, body: body ?? null, keepalive }).catch(() => {
    throw new Error(NO_ANSWER);
  });
  const answer: unknown = await response.json().catch(() => ({ message: NO_ANSWER }));

  if (!response.ok) {
    throw new Error((answer as { message: string }).message);
  }

  return answer as Data;
}

function toCasePath({ ticketNumber }: OpenTest, { key }: OpenCase): string {
  return `/api/tests/${ticketNumber}/cases/${key}`;
}
