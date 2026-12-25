import type { DatabaseSync } from 'node:sqlite';

import { saveEntry } from './entry-store';
import { isStarted, type ListedHandTest, type Submission } from './hand-test.domain';
import { writeResultsMessage } from './hand-test-message.domain';
import { readHandTest } from './hand-test-store';
import { keepNotesOfOlderPage } from './older-page';
import { addStreamMessage } from './stream-messages';

export interface SubmittedPage {
  ticketNumber: number;
  revision: number;
  toPath: (fileName: string) => string;
}

export function submitResults(
  database: DatabaseSync,
  { ticketNumber, revision, toPath }: SubmittedPage
): Submission | undefined {
  const handTest = readHandTest(database, ticketNumber, revision);

  if (handTest === undefined || !isStarted(handTest)) {
    return undefined;
  }

  const submission = countResults(handTest);
  addStreamMessage(database, ticketNumber, writeResultsMessage(handTest, toPath));
  keepNotesOfOlderPage(database, handTest);
  handTest.cases.forEach(({ key, entry }) => {
    const passedAt = entry.result === 'passed' ? (entry.passedAt ?? submission.submittedAt) : null;
    saveEntry(database, { ticketNumber, caseKey: key }, { isSent: true, passedAt });
  });
  const update = database.prepare(
    `UPDATE hand_tests SET submitted_revision = MAX(COALESCE(submitted_revision, 0), ?),
      submission = ? WHERE ticket_number = ?`
  );
  update.run(revision, JSON.stringify(submission), ticketNumber);
  return submission;
}

function countResults({ cases }: ListedHandTest): Submission {
  const passed = cases.filter(({ entry }) => entry.result === 'passed').length;
  const failed = cases.filter(({ entry }) => entry.result === 'failed').length;
  const submittedAt = new Date().toISOString();
  return { submittedAt, passed, failed, unchecked: cases.length - passed - failed };
}
