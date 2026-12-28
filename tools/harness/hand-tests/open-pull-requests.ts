import type { DatabaseSync } from 'node:sqlite';

import type { PullRequestSummary } from '../github-posts.domain';
import type { OpenPullRequest } from './hand-test.domain';

interface SavedPullRequest {
  pull: OpenPullRequest;
  wasSessionDone: boolean;
}

interface OpenPullRequestRow {
  ticket_number: number;
  ticket_title: string;
  number: number;
  address: string;
  was_session_done: number;
}

export function saveOpenPullRequest(
  database: DatabaseSync,
  ticketNumber: number,
  {
    pullRequest,
    isSessionDone,
  }: { pullRequest: PullRequestSummary | undefined; isSessionDone: boolean | undefined }
): void {
  if (pullRequest?.isOpen !== true) {
    const remove = database.prepare('DELETE FROM open_pull_requests WHERE ticket_number = ?');
    remove.run(ticketNumber);
    return;
  }

  const save = database.prepare(
    `INSERT INTO open_pull_requests (ticket_number, number, address, was_session_done)
    VALUES (?, ?, ?, 0)
    ON CONFLICT (ticket_number) DO UPDATE SET
      number = excluded.number, address = excluded.address`
  );
  save.run(ticketNumber, pullRequest.number, pullRequest.url);

  if (isSessionDone !== undefined) {
    const update = database.prepare(
      'UPDATE open_pull_requests SET was_session_done = ? WHERE ticket_number = ?'
    );
    update.run(Number(isSessionDone), ticketNumber);
  }
}

export function listOpenPullRequests(database: DatabaseSync): SavedPullRequest[] {
  const query = database.prepare(
    `SELECT ticket_number, ticket_title, number, address, was_session_done
    FROM open_pull_requests JOIN held_tickets USING (ticket_number)
    WHERE ticket_number NOT IN (SELECT ticket_number FROM finished_tickets)
    ORDER BY ticket_number`
  );
  const rows = query.all() as unknown as OpenPullRequestRow[];
  return rows.map(row => ({
    pull: {
      ticketNumber: row.ticket_number,
      title: row.ticket_title,
      number: row.number,
      address: row.address,
    },
    wasSessionDone: row.was_session_done === 1,
  }));
}
