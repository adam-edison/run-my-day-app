import type { DatabaseSync } from 'node:sqlite';

import { findNewKey, listCaseKeys, toLastNotesKey } from './case-keys.domain';
import {
  addScreenshot,
  readEntries,
  removeEntry,
  saveEntry,
  saveNotes,
  type CasePlace,
} from './entry-store';
import { hasNotes, type CaseEntry, type ListedHandTest } from './hand-test.domain';
import { readHandTest, readRevision } from './hand-test-store';

export function saveEntryFromPage(
  database: DatabaseSync,
  place: CasePlace,
  changes: Partial<Pick<CaseEntry, 'result' | 'notes'>>
): void {
  const newPlace = findNewPlace(database, place);
  saveEntry(database, place, changes);

  if (newPlace !== undefined && changes.notes !== undefined) {
    saveEntry(database, newPlace, { notes: changes.notes });
  }
}

export function addScreenshotFromPage(
  database: DatabaseSync,
  place: CasePlace,
  fileName: string
): void {
  const newPlace = findNewPlace(database, place);
  const places = newPlace === undefined ? [place] : [place, newPlace];
  places.forEach(listed => {
    addScreenshot(database, listed, fileName);
    saveEntry(database, listed, {});
  });
}

export function keepNotesOfOlderPage(
  database: DatabaseSync,
  { ticketNumber, cases }: ListedHandTest
): void {
  const entries = readEntries(database, ticketNumber);
  const drafts = cases.filter(({ entry }) => !entry.isSent && hasNotes(entry));

  drafts.forEach(({ key, entry }) => {
    const newPlace = findNewPlace(database, { ticketNumber, caseKey: key });

    if (newPlace === undefined || (entries.get(newPlace.caseKey)?.result ?? null) !== null) {
      return;
    }

    const lastPlace = { ticketNumber, caseKey: toLastNotesKey(newPlace.caseKey) };
    removeEntry(database, newPlace);
    removeEntry(database, lastPlace);
    saveNotes(database, lastPlace, { ...entry, isSent: true });
  });
}

function findNewPlace(
  database: DatabaseSync,
  { ticketNumber, caseKey }: CasePlace
): CasePlace | undefined {
  const newest = readHandTest(database, ticketNumber);

  if (newest === undefined || newest.cases.some(({ key }) => key === caseKey)) {
    return undefined;
  }

  const handTest = { ...newest, cases: newest.cases.map(({ testCase }) => testCase) };

  for (let revision = newest.revision - 1; revision > 0; revision -= 1) {
    const cases = readRevision(database, ticketNumber, revision)?.handTest.cases ?? [];
    const title = cases[listCaseKeys(cases).indexOf(caseKey)]?.title;

    if (title !== undefined) {
      const newKey = findNewKey(handTest, { key: caseKey, title });
      return newKey === undefined ? undefined : { ticketNumber, caseKey: newKey };
    }
  }

  return undefined;
}
