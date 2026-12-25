import type { DatabaseSync } from 'node:sqlite';

export interface StreamMessage {
  id: number;
  text: string;
}

export function addStreamMessage(database: DatabaseSync, ticketNumber: number, text: string): void {
  const insert = database.prepare(
    'INSERT INTO stream_messages (ticket_number, text) VALUES (?, ?)'
  );
  insert.run(ticketNumber, text);
}

export function listStreamMessages(database: DatabaseSync, ticketNumber: number): StreamMessage[] {
  const query = database.prepare(
    'SELECT id, text FROM stream_messages WHERE ticket_number = ? ORDER BY id'
  );
  return query.all(ticketNumber) as unknown as StreamMessage[];
}

export function removeStreamMessages(database: DatabaseSync, messages: StreamMessage[]): void {
  const remove = database.prepare('DELETE FROM stream_messages WHERE id = ?');
  messages.forEach(({ id }) => remove.run(id));
}
