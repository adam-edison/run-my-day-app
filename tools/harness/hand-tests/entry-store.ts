import type { DatabaseSync } from 'node:sqlite';

import { EMPTY_ENTRY, type CaseEntry, type CaseResult, type LastNotes } from './hand-test.domain';

export interface CasePlace {
  ticketNumber: number;
  caseKey: string;
}

interface EntryRow {
  case_key: string;
  result: CaseResult | null;
  notes: string;
  is_sent: number;
  passed_at: string | null;
}

interface ScreenshotRow {
  file_name: string;
  ticket_number: number;
  case_key: string;
}

export function readEntries(database: DatabaseSync, ticketNumber: number): Map<string, CaseEntry> {
  const entryQuery = database.prepare('SELECT * FROM hand_test_entries WHERE ticket_number = ?');
  const pictureQuery = database.prepare(
    'SELECT * FROM hand_test_screenshots WHERE ticket_number = ? ORDER BY rowid'
  );
  const rows = entryQuery.all(ticketNumber) as unknown as EntryRow[];
  const pictures = pictureQuery.all(ticketNumber) as unknown as ScreenshotRow[];
  const entries = rows.map(row => {
    const own = pictures.filter(picture => picture.case_key === row.case_key);
    const entry = {
      result: row.result,
      notes: row.notes,
      screenshots: own.map(picture => picture.file_name),
      isSent: row.is_sent === 1,
      passedAt: row.passed_at,
    };
    return [row.case_key, entry] as const;
  });
  return new Map(entries);
}

export function saveEntry(
  database: DatabaseSync,
  { ticketNumber, caseKey }: CasePlace,
  changes: Partial<Omit<CaseEntry, 'screenshots'>>
): void {
  const before = readEntries(database, ticketNumber).get(caseKey) ?? EMPTY_ENTRY;
  const { result, notes, isSent, passedAt } = { ...before, isSent: false, ...changes };
  const save = database.prepare(
    `INSERT OR REPLACE INTO hand_test_entries
      (ticket_number, case_key, result, notes, is_sent, passed_at) VALUES (?, ?, ?, ?, ?, ?)`
  );
  save.run(ticketNumber, caseKey, result, notes, Number(isSent), passedAt);
}

export function saveNotes(
  database: DatabaseSync,
  place: CasePlace,
  { notes, screenshots, isSent }: LastNotes & { isSent: boolean }
): void {
  saveEntry(database, place, { notes, isSent });
  screenshots.forEach(fileName => addScreenshot(database, place, fileName));
}

export function removeEntry(database: DatabaseSync, { ticketNumber, caseKey }: CasePlace): void {
  const tables = ['hand_test_entries', 'hand_test_screenshots'];
  tables.forEach(table => {
    const remove = database.prepare(
      `DELETE FROM ${table} WHERE ticket_number = ? AND case_key = ?`
    );
    remove.run(ticketNumber, caseKey);
  });
}

export function addScreenshot(
  database: DatabaseSync,
  { ticketNumber, caseKey }: CasePlace,
  fileName: string
): void {
  const insert = database.prepare(
    `INSERT OR IGNORE INTO hand_test_screenshots (file_name, ticket_number, case_key)
      VALUES (?, ?, ?)`
  );
  insert.run(fileName, ticketNumber, caseKey);
}

export function removeScreenshot(database: DatabaseSync, fileName: string): void {
  const remove = database.prepare(
    'DELETE FROM hand_test_screenshots WHERE file_name = ? RETURNING *'
  );
  const rows = remove.all(fileName) as unknown as ScreenshotRow[];
  rows.forEach(row =>
    saveEntry(database, { ticketNumber: row.ticket_number, caseKey: row.case_key }, {})
  );
}

export function findScreenshotTicket(database: DatabaseSync, fileName: string): number | undefined {
  const query = database.prepare('SELECT * FROM hand_test_screenshots WHERE file_name = ?');
  const row = query.get(fileName) as unknown as ScreenshotRow | undefined;
  return row?.ticket_number;
}
