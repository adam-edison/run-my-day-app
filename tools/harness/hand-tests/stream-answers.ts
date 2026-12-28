import type { DatabaseSync } from 'node:sqlite';

export interface StreamAnswer {
  text: string;
  answeredAt: string;
  isDelivered: boolean;
}

interface StreamAnswerRow {
  text: string;
  answered_at: string;
  is_delivered: number;
}

export function saveStreamAnswer(database: DatabaseSync, ticketNumber: number, text: string): void {
  const save = database.prepare(
    `INSERT OR REPLACE INTO stream_answers (ticket_number, text, answered_at, is_delivered)
    VALUES (?, ?, ?, 0)`
  );
  save.run(ticketNumber, text, new Date().toISOString());
}

export function readStreamAnswer(
  database: DatabaseSync,
  ticketNumber: number
): StreamAnswer | undefined {
  const query = database.prepare('SELECT * FROM stream_answers WHERE ticket_number = ?');
  const row = query.get(ticketNumber) as unknown as StreamAnswerRow | undefined;
  return row === undefined
    ? undefined
    : { text: row.text, answeredAt: row.answered_at, isDelivered: row.is_delivered === 1 };
}

export function markAnswerDelivered(
  database: DatabaseSync,
  ticketNumber: number,
  { answeredAt }: StreamAnswer
): void {
  const update = database.prepare(
    'UPDATE stream_answers SET is_delivered = 1 WHERE ticket_number = ? AND answered_at = ?'
  );
  update.run(ticketNumber, answeredAt);
}

export function hasNewAnswer(database: DatabaseSync, since: string): boolean {
  const query = database.prepare(
    'SELECT 1 FROM stream_answers WHERE is_delivered = 0 AND answered_at > ?'
  );
  return query.get(since) !== undefined;
}
