import type { DatabaseSync } from 'node:sqlite';

import type { PullRequestSummary } from '../github-posts.domain';
import type { OpenPullRequest } from './hand-test.domain';

interface OpenPullRequestRow {
  ticket_number: number;
  ticket_title: string;
  number: number;
  address: string;
}

export function saveOpenPullRequest(
  database: DatabaseSync,
  ticketNumber: number,
  pullRequest: PullRequestSummary | undefined
): void {
  if (pullRequest?.isOpen !== true) {
    const remove = database.prepare('DELETE FROM open_pull_requests WHERE ticket_number = ?');
    remove.run(ticketNumber);
    return;
  }

  const save = database.prepare(
    'INSERT OR REPLACE INTO open_pull_requests (ticket_number, number, address) VALUES (?, ?, ?)'
  );
  save.run(ticketNumber, pullRequest.number, pullRequest.url);
}

export function listOpenPullRequests(database: DatabaseSync): OpenPullRequest[] {
  const query = database.prepare(
    `SELECT ticket_number, ticket_title, number, address
    FROM open_pull_requests JOIN held_tickets USING (ticket_number)
    WHERE ticket_number NOT IN (SELECT ticket_number FROM finished_tickets)
    ORDER BY ticket_number`
  );
  const rows = query.all() as unknown as OpenPullRequestRow[];
  return rows.map(row => ({
    ticketNumber: row.ticket_number,
    title: row.ticket_title,
    number: row.number,
    address: row.address,
  }));
}
