import type { DatabaseSync } from 'node:sqlite';

export interface FinishedTicket {
  ticketNumber: number;
  reason: string;
  isSessionTold: boolean;
  isSessionDone: boolean;
}

interface FinishedTicketRow {
  ticket_number: number;
  reason: string;
  is_session_told: number;
  is_session_done: number;
}

export function readFinishedTicket(
  database: DatabaseSync,
  ticketNumber: number
): FinishedTicket | undefined {
  const query = database.prepare('SELECT * FROM finished_tickets WHERE ticket_number = ?');
  const row = query.get(ticketNumber) as unknown as FinishedTicketRow | undefined;
  return row === undefined
    ? undefined
    : {
        ticketNumber: row.ticket_number,
        reason: row.reason,
        isSessionTold: row.is_session_told === 1,
        isSessionDone: row.is_session_done === 1,
      };
}

export function saveFinishedTicket(
  database: DatabaseSync,
  ticketNumber: number,
  reason: string
): void {
  const insert = database.prepare(
    `INSERT OR IGNORE INTO finished_tickets
    (ticket_number, reason, is_session_told, is_session_done) VALUES (?, ?, 0, 0)`
  );
  insert.run(ticketNumber, reason);
}

export function saveSessionTold(database: DatabaseSync, ticketNumber: number): void {
  const update = database.prepare(
    'UPDATE finished_tickets SET is_session_told = 1 WHERE ticket_number = ?'
  );
  update.run(ticketNumber);
}

export function saveSessionDone(database: DatabaseSync, ticketNumber: number): void {
  const update = database.prepare(
    'UPDATE finished_tickets SET is_session_done = 1 WHERE ticket_number = ?'
  );
  update.run(ticketNumber);
}

export function removeFinishedTicket(database: DatabaseSync, ticketNumber: number): void {
  const remove = database.prepare('DELETE FROM finished_tickets WHERE ticket_number = ?');
  remove.run(ticketNumber);
}
