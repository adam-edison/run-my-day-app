import type { DatabaseSync } from 'node:sqlite';

import type { MergeReadiness, PullReadiness } from '../../github/merge-readiness';
import type { PullRequestSummary } from '../github-posts.domain';

export interface SavedPullRequest {
  ticketNumber: number;
  number: number;
  readiness: MergeReadiness;
  isReadinessTold: boolean;
}

interface SavedPullRequestRow {
  ticket_number: number;
  number: number;
  readiness: MergeReadiness | null;
  is_told: number | null;
}

export function saveOpenPullRequest(
  database: DatabaseSync,
  ticketNumber: number,
  pullRequest: PullRequestSummary | undefined
): void {
  if (pullRequest?.isOpen !== true) {
    const remove = database.prepare('DELETE FROM ticket_pull_requests WHERE ticket_number = ?');
    remove.run(ticketNumber);
    return;
  }

  const save = database.prepare(
    'INSERT OR REPLACE INTO ticket_pull_requests (ticket_number, number) VALUES (?, ?)'
  );
  save.run(ticketNumber, pullRequest.number);
}

export function savePullReadiness(
  database: DatabaseSync,
  { number, commit, readiness }: PullReadiness
): void {
  const save = database.prepare(
    `INSERT INTO pull_request_readiness (number, commit_id, readiness, is_told)
    VALUES (?, ?, ?, 0)
    ON CONFLICT (number) DO UPDATE SET
      is_told = is_told AND commit_id = excluded.commit_id AND readiness = excluded.readiness,
      commit_id = excluded.commit_id, readiness = excluded.readiness`
  );
  save.run(number, commit, readiness);
}

export function markReadinessTold(database: DatabaseSync, number: number): void {
  const update = database.prepare('UPDATE pull_request_readiness SET is_told = 1 WHERE number = ?');
  update.run(number);
}

export function listOpenPullRequests(database: DatabaseSync): SavedPullRequest[] {
  const query = database.prepare(
    `SELECT ticket_number, number, readiness, is_told
    FROM ticket_pull_requests JOIN held_tickets USING (ticket_number)
      LEFT JOIN pull_request_readiness USING (number)
    WHERE ticket_number NOT IN (SELECT ticket_number FROM finished_tickets)
    ORDER BY ticket_number`
  );
  const rows = query.all() as unknown as SavedPullRequestRow[];
  return rows.map(row => ({
    ticketNumber: row.ticket_number,
    number: row.number,
    readiness: row.readiness ?? 'checking',
    isReadinessTold: row.is_told === 1,
  }));
}
