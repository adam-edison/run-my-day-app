import type { DatabaseSync } from 'node:sqlite';

import type { BuildState, TicketBuild } from './ticket-builds.domain';

interface TicketBuildRow {
  ticket_number: number;
  areas: string;
  state: BuildState;
}

export function listOpenBuilds(database: DatabaseSync): TicketBuild[] {
  const query = database.prepare(
    `SELECT ticket_number, areas,
      CASE WHEN ticket_number IN (SELECT ticket_number FROM ticket_pull_requests)
        THEN 'building' ELSE state END AS state
    FROM ticket_builds JOIN held_tickets USING (ticket_number)
    WHERE ticket_number NOT IN (SELECT ticket_number FROM finished_tickets)
    ORDER BY asked_at, ticket_number`
  );
  const rows = query.all() as unknown as TicketBuildRow[];
  return rows.map(row => ({
    ticketNumber: row.ticket_number,
    areas: JSON.parse(row.areas) as string[],
    state: row.state,
  }));
}

export function saveNewBuild(database: DatabaseSync, build: TicketBuild): void {
  const save = database.prepare(
    'INSERT OR REPLACE INTO ticket_builds (ticket_number, areas, state) VALUES (?, ?, ?)'
  );
  save.run(build.ticketNumber, JSON.stringify(build.areas), build.state);
}

export function saveBuildWaiting(database: DatabaseSync, ticketNumber: number): void {
  const update = database.prepare(
    `UPDATE ticket_builds SET state = 'waiting', asked_at = COALESCE(asked_at, ?)
    WHERE ticket_number = ?`
  );
  update.run(new Date().toISOString(), ticketNumber);
}

export function saveBuildStarted(database: DatabaseSync, ticketNumber: number): void {
  const update = database.prepare(
    "UPDATE ticket_builds SET state = 'building' WHERE ticket_number = ?"
  );
  update.run(ticketNumber);
}
