import type { DatabaseSync } from 'node:sqlite';

import { readEntries, removeEntry, saveEntry, saveNotes } from './entry-store';
import { findNewKey, listCaseKeys, toLastNotesKey } from './case-keys.domain';
import {
  hasContent,
  hasNotes,
  NEW_APP,
  type HandTest,
  type ListedHandTest,
} from './hand-test.domain';
import { readHandTest, saveApp } from './hand-test-store';

const RESTARTED_APP = {
  state: 'starting',
  triedAt: null,
  refusedCommit: null,
  refusedMain: null,
  isMainMerged: false,
} as const;

export interface NewHandTest {
  ticketNumber: number;
  handTest: HandTest;
  needsApp: boolean;
  casesToRepeat: number[];
}

export function saveHandTest(database: DatabaseSync, published: NewHandTest): void {
  const { ticketNumber, handTest, needsApp, casesToRepeat } = published;
  const before = readHandTest(database, ticketNumber);
  const isSame = before !== undefined && isSameText(before, handTest);

  if (isSame && casesToRepeat.length === 0) {
    updateNeedsApp(database, ticketNumber, needsApp);
    if (before.isWaiting) {
      saveApp(database, ticketNumber, RESTARTED_APP);
    }

    return;
  }

  if (before !== undefined) {
    clearFinishedEntries(database, before, published);
    moveDrafts(database, before, handTest);
    keepLastNotes(database, before, published);
  }

  const revision = (before?.revision ?? 0) + 1;
  const insert = database.prepare(
    `INSERT INTO hand_test_revisions (ticket_number, revision, content, revised_at)
      VALUES (?, ?, ?, ?)`
  );
  insert.run(ticketNumber, revision, JSON.stringify(handTest), new Date().toISOString());
  const app = { ...NEW_APP, ...before?.app, ...RESTARTED_APP };
  const save = database.prepare(
    `INSERT INTO hand_tests (ticket_number, needs_app, revision, app) VALUES (?, ?, ?, ?)
      ON CONFLICT (ticket_number) DO UPDATE SET
        needs_app = excluded.needs_app, revision = excluded.revision, app = excluded.app`
  );
  save.run(ticketNumber, Number(needsApp), revision, JSON.stringify(app));
}

function isSameText(before: ListedHandTest, handTest: HandTest): boolean {
  const { title, setup, cases } = before;
  const beforeText = { title, setup, cases: cases.map(({ testCase }) => testCase) };
  return JSON.stringify(beforeText) === JSON.stringify(handTest);
}

function updateNeedsApp(database: DatabaseSync, ticketNumber: number, needsApp: boolean): void {
  const update = database.prepare('UPDATE hand_tests SET needs_app = ? WHERE ticket_number = ?');
  update.run(Number(needsApp), ticketNumber);
}

function clearFinishedEntries(
  database: DatabaseSync,
  { ticketNumber }: ListedHandTest,
  { handTest, casesToRepeat }: NewHandTest
): void {
  const newKeys = listCaseKeys(handTest.cases);
  const repeatedKeys = casesToRepeat.map(number => newKeys[number - 1]);
  const entries = [...readEntries(database, ticketNumber)];
  const finished = entries.filter(
    ([caseKey, { isSent, result }]) =>
      isSent && (repeatedKeys.includes(caseKey) || result !== 'passed')
  );
  const drafts = entries.filter(
    ([caseKey, { isSent }]) => !isSent && repeatedKeys.includes(caseKey)
  );
  finished.forEach(([caseKey]) => removeEntry(database, { ticketNumber, caseKey }));
  drafts.forEach(([caseKey]) =>
    saveEntry(database, { ticketNumber, caseKey }, { result: null, passedAt: null })
  );
}

function moveDrafts(database: DatabaseSync, before: ListedHandTest, handTest: HandTest): void {
  const { ticketNumber } = before;
  const drafts = before.cases.filter(({ entry }) => !entry.isSent && hasContent(entry));

  drafts.forEach(({ key, testCase, entry }) => {
    const caseKey = findNewKey(handTest, { key, title: testCase.title });

    if (caseKey !== undefined && caseKey !== key) {
      saveNotes(database, { ticketNumber, caseKey }, { ...entry, isSent: false });
    }
  });
}

function keepLastNotes(
  database: DatabaseSync,
  { ticketNumber, cases }: ListedHandTest,
  { handTest, casesToRepeat }: NewHandTest
): void {
  const newKeys = listCaseKeys(handTest.cases);
  const repeatedKeys = casesToRepeat.map(number => newKeys[number - 1]);

  cases.forEach(({ key, testCase, entry, lastNotes }) => {
    const newKey = findNewKey(handTest, { key, title: testCase.title });
    const isAskedAgain = newKey !== key || repeatedKeys.includes(key) || entry.result !== 'passed';
    const notes = entry.isSent && isAskedAgain && hasNotes(entry) ? entry : lastNotes;

    if (newKey !== undefined && notes !== undefined) {
      const place = { ticketNumber, caseKey: toLastNotesKey(newKey) };
      saveNotes(database, place, { ...notes, isSent: true });
    }
  });
}
