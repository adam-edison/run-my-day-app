import type { DatabaseSync } from 'node:sqlite';

import { listCaseKeys, toLastNotesKey } from './case-keys.domain';
import { readEntries } from './entry-store';
import {
  EMPTY_ENTRY,
  isPassedBefore,
  NEW_APP,
  type CaseLabel,
  type HandTest,
  type HandTestApp,
  type ListedCase,
  type ListedHandTest,
  type Submission,
} from './hand-test.domain';

const SENTENCE_END = /\n|(?<=[.!?])\s+/;
const TICKET_TABLES = [
  'hand_tests',
  'hand_test_revisions',
  'hand_test_entries',
  'hand_test_screenshots',
  'stream_messages',
  'ticket_pull_requests',
];

interface HandTestRow {
  ticket_number: number;
  needs_app: number;
  revision: number;
  submitted_revision: number | null;
  submission: string | null;
  app: string;
}

interface OlderHandTest extends Omit<HandTest, 'setup'> {
  preconditions: string;
}

interface Revision {
  handTest: HandTest;
  revisedAt: string;
}

export function listHandTests(database: DatabaseSync): ListedHandTest[] {
  const query = database.prepare(
    `SELECT ticket_number FROM hand_tests
    WHERE ticket_number NOT IN (SELECT ticket_number FROM finished_tickets)
    ORDER BY ticket_number`
  );
  const rows = query.all() as unknown as { ticket_number: number }[];
  return rows.flatMap(row => readHandTest(database, row.ticket_number) ?? []);
}

export function readHandTest(
  database: DatabaseSync,
  ticketNumber: number,
  wantedRevision?: number
): ListedHandTest | undefined {
  const query = database.prepare('SELECT * FROM hand_tests WHERE ticket_number = ?');
  const row = query.get(ticketNumber) as unknown as HandTestRow | undefined;

  if (row === undefined) {
    return undefined;
  }

  const revision = wantedRevision ?? row.revision;
  const content = readRevision(database, ticketNumber, revision);

  if (content === undefined) {
    return undefined;
  }

  const { handTest, revisedAt } = content;
  const cases = listCases(database, row, handTest);
  const isRevised = row.revision > (row.submitted_revision ?? 0);
  return {
    ticketNumber,
    title: handTest.title,
    setup: handTest.setup,
    revision,
    revisedAt,
    needsApp: row.needs_app === 1,
    app: { ...NEW_APP, ...(JSON.parse(row.app) as Partial<HandTestApp>) },
    cases,
    submission: row.submission === null ? undefined : (JSON.parse(row.submission) as Submission),
    isWaiting: isRevised && cases.some(({ entry }) => !isPassedBefore(entry)),
  };
}

export function saveApp(
  database: DatabaseSync,
  ticketNumber: number,
  changes: Partial<HandTestApp>
): void {
  const query = database.prepare('SELECT app FROM hand_tests WHERE ticket_number = ?');
  const row = query.get(ticketNumber) as { app: string } | undefined;

  if (row === undefined) {
    return;
  }

  const app = { ...(JSON.parse(row.app) as HandTestApp), ...changes };
  const update = database.prepare('UPDATE hand_tests SET app = ? WHERE ticket_number = ?');
  update.run(JSON.stringify(app), ticketNumber);
}

export function removeHandTest(database: DatabaseSync, ticketNumber: number): void {
  TICKET_TABLES.forEach(table => {
    const remove = database.prepare(`DELETE FROM ${table} WHERE ticket_number = ?`);
    remove.run(ticketNumber);
  });
}

export function readRevision(
  database: DatabaseSync,
  ticketNumber: number,
  revision: number
): Revision | undefined {
  const query = database.prepare(
    'SELECT content, revised_at FROM hand_test_revisions WHERE ticket_number = ? AND revision = ?'
  );
  const row = query.get(ticketNumber, revision) as
    { content: string; revised_at: string } | undefined;

  if (row === undefined) {
    return undefined;
  }

  const saved = JSON.parse(row.content) as HandTest | OlderHandTest;
  return { handTest: toHandTest(saved), revisedAt: row.revised_at };
}

function toHandTest(saved: HandTest | OlderHandTest): HandTest {
  if ('setup' in saved) {
    return saved;
  }

  const { title, preconditions, cases } = saved;
  const sentences = preconditions.split(SENTENCE_END).map(text => text.replace(/^- /, '').trim());
  const setup = sentences.filter(text => text !== '').map(text => ({ text }));
  return { title, setup, cases };
}

function listCases(database: DatabaseSync, row: HandTestRow, handTest: HandTest): ListedCase[] {
  const entries = readEntries(database, row.ticket_number);
  const keys = listCaseKeys(handTest.cases);
  const isRetest = row.submitted_revision !== null && row.revision > row.submitted_revision;
  const submitted = isRetest
    ? readRevision(database, row.ticket_number, row.submitted_revision ?? 0)?.handTest
    : undefined;
  return handTest.cases.map((testCase, index) => {
    const key = keys[index] ?? '';
    const entry = entries.get(key) ?? EMPTY_ENTRY;
    const lastNotes = entries.get(toLastNotesKey(key));
    const label =
      submitted === undefined || isPassedBefore(entry)
        ? undefined
        : chooseLabel(submitted, { key, title: testCase.title });
    return { key, number: index + 1, testCase, entry, lastNotes, label };
  });
}

function chooseLabel(
  submitted: HandTest,
  { key, title }: { key: string; title: string }
): CaseLabel {
  if (listCaseKeys(submitted.cases).includes(key)) {
    return 'Test again';
  }

  return submitted.cases.some(testCase => testCase.title === title) ? 'Changed' : 'New';
}
