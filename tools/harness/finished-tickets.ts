import type { DatabaseSync } from 'node:sqlite';

import type { Harness } from './harness.domain';
import { withProgressStore } from './progress-store';

interface TicketEnd {
  ticketNumber: number;
  reason: string;
  isTicketClosed: boolean;
}

export interface FinishedTicket extends TicketEnd {
  isSessionTold: boolean;
  isSessionDone: boolean;
}

interface FinishedTicketRow {
  ticket_number: number;
  reason: string;
  is_ticket_closed: number;
  is_session_told: number;
  is_session_done: number;
}

export function findFinishedTicket(
  { databasePath }: Pick<Harness, 'databasePath'>,
  ticketNumber: number
): FinishedTicket | undefined {
  return withProgressStore(databasePath, database => readFinishedTicket(database, ticketNumber));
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
        isTicketClosed: row.is_ticket_closed === 1,
        isSessionTold: row.is_session_told === 1,
        isSessionDone: row.is_session_done === 1,
      };
}

export function saveFinishedTicket(database: DatabaseSync, end: TicketEnd): void {
  const save = database.prepare(
    `INSERT INTO finished_tickets
    (ticket_number, reason, is_ticket_closed, is_session_told, is_session_done)
    VALUES (?, ?, ?, 0, 0)
    ON CONFLICT (ticket_number) DO UPDATE SET is_ticket_closed = excluded.is_ticket_closed`
  );
  const isTicketClosed = Number(end.isTicketClosed);
  save.run(end.ticketNumber, end.reason, isTicketClosed);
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

export function takeBackSessionDone(database: DatabaseSync, ticketNumber: number): void {
  const update = database.prepare(
    `UPDATE finished_tickets SET is_session_told = 0, is_session_done = 0
    WHERE ticket_number = ?`
  );
  update.run(ticketNumber);
}

export function removeFinishedTicket(database: DatabaseSync, ticketNumber: number): void {
  const remove = database.prepare('DELETE FROM finished_tickets WHERE ticket_number = ?');
  remove.run(ticketNumber);
}
