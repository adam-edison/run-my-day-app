import type { ListedCase, ListedHandTest } from '../hand-test.domain';

const NO_ANSWER = 'The harness does not answer.';

export interface OpenCase extends ListedCase {
  isUnsaved?: boolean;
  saving?: Promise<void> | undefined;
}

export interface OpenTest extends ListedHandTest {
  cases: OpenCase[];
}

export function hasNewContent({ entry }: OpenCase): boolean {
  const hasContent =
    entry.result !== null || entry.notes.trim() !== '' || entry.screenshots.length > 0;
  return !entry.isSent && hasContent;
}

export function isPassedBefore({ entry }: OpenCase): boolean {
  return entry.isSent && entry.result === 'passed' && entry.passedAt !== null;
}

export async function loadJson<Data>(path: string): Promise<Data> {
  return send<Data>('GET', path);
}

export function saveEntry(test: OpenTest, listed: OpenCase): Promise<void> {
  listed.isUnsaved = true;
  listed.entry.isSent = false;
  listed.saving ??= saveWhileChanged(test, listed).finally(() => {
    listed.saving = undefined;
  });
  return listed.saving;
}

export async function saveUnsavedEntries(test: OpenTest): Promise<void> {
  const unsaved = test.cases.filter(listed => listed.isUnsaved || listed.saving !== undefined);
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

async function saveWhileChanged(test: OpenTest, listed: OpenCase): Promise<void> {
  while (listed.isUnsaved) {
    const { result, notes } = listed.entry;
    listed.isUnsaved = false;

    try {
      await send('PUT', toCasePath(test, listed), JSON.stringify({ result, notes }));
    } catch (error) {
      listed.isUnsaved = true;
      throw error;
    }
  }
}

async function send<Data>(method: string, path: string, body?: string | File): Promise<Data> {
  const response = await fetch(path, { method, body: body ?? null }).catch(() => {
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
