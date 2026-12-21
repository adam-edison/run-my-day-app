import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import type { HeldTicket } from './harness.domain';

const CREATE_HELD_TICKETS = `
  CREATE TABLE IF NOT EXISTS held_tickets (
    stream INTEGER PRIMARY KEY,
    ticket_number INTEGER NOT NULL UNIQUE,
    ticket_title TEXT NOT NULL
  )
`;

interface HeldTicketRow {
  stream: number;
  ticket_number: number;
  ticket_title: string;
}

export function openProgressStore(databasePath: string): DatabaseSync {
  const folder = dirname(databasePath);
  mkdirSync(folder, { recursive: true });
  const database = new DatabaseSync(databasePath);
  database.exec(CREATE_HELD_TICKETS);
  return database;
}

export function listHeldTickets(database: DatabaseSync): HeldTicket[] {
  const query = database.prepare('SELECT stream, ticket_number, ticket_title FROM held_tickets');
  const rows = query.all() as unknown as HeldTicketRow[];
  return rows.map(row => ({
    stream: row.stream,
    ticketNumber: row.ticket_number,
    ticketTitle: row.ticket_title,
  }));
}

export function holdTicket(database: DatabaseSync, held: HeldTicket): void {
  const insert = database.prepare(
    'INSERT INTO held_tickets (stream, ticket_number, ticket_title) VALUES (?, ?, ?)'
  );
  insert.run(held.stream, held.ticketNumber, held.ticketTitle);
}

export function freeStream(database: DatabaseSync, stream: number): HeldTicket | undefined {
  const heldTickets = listHeldTickets(database);
  const held = heldTickets.find(ticket => ticket.stream === stream);
  const remove = database.prepare('DELETE FROM held_tickets WHERE stream = ?');
  remove.run(stream);
  return held;
}
