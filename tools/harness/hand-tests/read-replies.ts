import type { DatabaseSync } from 'node:sqlite';

export function saveReadReplies(
  database: DatabaseSync,
  ticketNumber: number,
  readUntil: string
): void {
  const save = database.prepare(
    `INSERT INTO read_replies (ticket_number, read_until) VALUES (?, ?)
    ON CONFLICT (ticket_number) DO UPDATE SET read_until = max(read_until, excluded.read_until)`
  );
  save.run(ticketNumber, readUntil);
}

export function findReadUntil(database: DatabaseSync, ticketNumber: number): string {
  const query = database.prepare('SELECT read_until FROM read_replies WHERE ticket_number = ?');
  const row = query.get(ticketNumber) as { read_until: string } | undefined;
  return row?.read_until ?? '';
}
