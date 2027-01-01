import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { CREATE_HAND_TEST_TABLES } from './hand-tests/hand-test-tables';
import type { HeldTicket } from './harness.domain';

const BUSY_TIMEOUT_MILLISECONDS = 5000;

const CREATE_HELD_TICKETS = `
  CREATE TABLE IF NOT EXISTS held_tickets (
    stream INTEGER PRIMARY KEY,
    ticket_number INTEGER NOT NULL UNIQUE,
    ticket_title TEXT NOT NULL
  )
`;

const CREATE_STREAM_SESSIONS = `
  CREATE TABLE IF NOT EXISTS stream_sessions (
    stream INTEGER PRIMARY KEY,
    tag TEXT NOT NULL UNIQUE,
    session_id TEXT,
    was_working INTEGER NOT NULL,
    is_reconnect_waiting INTEGER NOT NULL
  )
`;

const CREATE_SESSION_OPTIONS = `
  CREATE TABLE IF NOT EXISTS session_options (
    stream INTEGER PRIMARY KEY,
    model TEXT NOT NULL,
    effort TEXT NOT NULL
  )
`;

const CREATE_TICKET_POST_TIMES = `
  CREATE TABLE IF NOT EXISTS ticket_post_times (
    ticket_number INTEGER PRIMARY KEY,
    held_at TEXT NOT NULL,
    seen_at TEXT NOT NULL
  )
`;

const CREATE_STREAM_PLACES = `
  CREATE TABLE IF NOT EXISTS stream_places (
    stream INTEGER PRIMARY KEY,
    computer TEXT NOT NULL,
    app_copy_id TEXT NOT NULL UNIQUE,
    is_running INTEGER NOT NULL
  )
`;

const CREATE_USED_COMPUTERS = `
  CREATE TABLE IF NOT EXISTS used_computers (
    computer TEXT PRIMARY KEY,
    may_run INTEGER NOT NULL
  )
`;

const CREATE_FINISHED_TICKETS = `
  CREATE TABLE IF NOT EXISTS finished_tickets (
    ticket_number INTEGER PRIMARY KEY,
    reason TEXT NOT NULL,
    is_ticket_closed INTEGER NOT NULL,
    is_session_told INTEGER NOT NULL,
    is_session_done INTEGER NOT NULL
  )
`;

const CREATE_TICKET_BUILDS = `
  CREATE TABLE IF NOT EXISTS ticket_builds (
    ticket_number INTEGER PRIMARY KEY,
    areas TEXT NOT NULL,
    state TEXT NOT NULL,
    asked_at TEXT
  )
`;

const CREATE_READ_TEST_RUNS = `
  CREATE TABLE IF NOT EXISTS read_test_runs (
    run_id INTEGER NOT NULL,
    attempt INTEGER NOT NULL,
    PRIMARY KEY (run_id, attempt)
  )
`;

const CREATE_FLAKY_TEST_TICKETS = `
  CREATE TABLE IF NOT EXISTS flaky_test_tickets (
    ticket_number INTEGER PRIMARY KEY,
    test TEXT NOT NULL
  )
`;

const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";
const START_POST_TIMES = `
  INSERT OR REPLACE INTO ticket_post_times (ticket_number, held_at, seen_at)
  VALUES (?, ${NOW}, ${NOW})
`;

const START_MISSING_POST_TIMES = `
  INSERT OR IGNORE INTO ticket_post_times (ticket_number, held_at, seen_at)
  SELECT ticket_number, ${NOW}, ${NOW} FROM held_tickets
`;

export interface PostTimes {
  heldAt: string;
  seenAt: string;
}

interface HeldTicketRow {
  stream: number;
  ticket_number: number;
  ticket_title: string;
}

export function withProgressStore<Result>(
  databasePath: string,
  work: (database: DatabaseSync) => Result
): Result {
  const database = openProgressStore(databasePath);

  try {
    return work(database);
  } finally {
    database.close();
  }
}

export function openProgressStore(databasePath: string): DatabaseSync {
  const folder = dirname(databasePath);
  mkdirSync(folder, { recursive: true });
  const database = new DatabaseSync(databasePath, { timeout: BUSY_TIMEOUT_MILLISECONDS });
  database.exec(CREATE_HELD_TICKETS);
  database.exec(CREATE_STREAM_SESSIONS);
  database.exec(CREATE_SESSION_OPTIONS);
  database.exec(CREATE_TICKET_POST_TIMES);
  database.exec(CREATE_STREAM_PLACES);
  database.exec(CREATE_USED_COMPUTERS);
  database.exec(CREATE_FINISHED_TICKETS);
  database.exec(CREATE_TICKET_BUILDS);
  database.exec(CREATE_READ_TEST_RUNS);
  database.exec(CREATE_FLAKY_TEST_TICKETS);
  database.exec(CREATE_HAND_TEST_TABLES);
  database.exec(START_MISSING_POST_TIMES);
  return database;
}

export function inTransaction<Result>(database: DatabaseSync, work: () => Result): Result {
  database.exec('BEGIN IMMEDIATE');

  try {
    const result = work();
    database.exec('COMMIT');
    return result;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

export function listHeldTickets(database: DatabaseSync): HeldTicket[] {
  const query = database.prepare('SELECT stream, ticket_number, ticket_title FROM held_tickets');
  const rows = query.all() as unknown as HeldTicketRow[];
  return rows.map(toHeldTicket);
}

export function holdTicket(database: DatabaseSync, held: HeldTicket): void {
  const insert = database.prepare(
    'INSERT INTO held_tickets (stream, ticket_number, ticket_title) VALUES (?, ?, ?)'
  );
  insert.run(held.stream, held.ticketNumber, held.ticketTitle);
  const startPostTimes = database.prepare(START_POST_TIMES);
  startPostTimes.run(held.ticketNumber);
}

export function readPostTimes(database: DatabaseSync, ticketNumber: number): PostTimes {
  const query = database.prepare(
    'SELECT held_at, seen_at FROM ticket_post_times WHERE ticket_number = ?'
  );
  const row = query.get(ticketNumber) as { held_at: string; seen_at: string };
  return { heldAt: row.held_at, seenAt: row.seen_at };
}

export function restartHold(database: DatabaseSync, ticketNumber: number): void {
  const update = database.prepare(
    `UPDATE ticket_post_times SET held_at = ${NOW} WHERE ticket_number = ?`
  );
  update.run(ticketNumber);
}

export function savePostsSeenAt(
  database: DatabaseSync,
  ticketNumber: number,
  seenAt: string
): void {
  const update = database.prepare(
    'UPDATE ticket_post_times SET seen_at = ? WHERE ticket_number = ?'
  );
  update.run(seenAt, ticketNumber);
}

export function freeStream(database: DatabaseSync, stream: number): HeldTicket | undefined {
  const remove = database.prepare(
    'DELETE FROM held_tickets WHERE stream = ? RETURNING stream, ticket_number, ticket_title'
  );
  const row = remove.get(stream) as unknown as HeldTicketRow | undefined;

  if (row === undefined) {
    return undefined;
  }

  const removePostTimes = database.prepare('DELETE FROM ticket_post_times WHERE ticket_number = ?');
  removePostTimes.run(row.ticket_number);
  const removeFinish = database.prepare('DELETE FROM finished_tickets WHERE ticket_number = ?');
  removeFinish.run(row.ticket_number);
  const removeBuild = database.prepare('DELETE FROM ticket_builds WHERE ticket_number = ?');
  removeBuild.run(row.ticket_number);
  return toHeldTicket(row);
}

function toHeldTicket(row: HeldTicketRow): HeldTicket {
  return { stream: row.stream, ticketNumber: row.ticket_number, ticketTitle: row.ticket_title };
}
