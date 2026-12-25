import type { DatabaseSync } from 'node:sqlite';

import type { SessionOptions, StreamSession } from './stream-session.domain';

const SESSION_COLUMNS = 'stream, tag, session_id, was_working, is_reconnect_waiting';

interface StreamSessionRow {
  stream: number;
  tag: string;
  session_id: string | null;
  was_working: number;
  is_reconnect_waiting: number;
  model: string | null;
  effort: SessionOptions['effort'] | null;
}

export function listStreamSessions(database: DatabaseSync): StreamSession[] {
  const query = database.prepare(
    `SELECT ${SESSION_COLUMNS}, model, effort
    FROM stream_sessions LEFT JOIN session_options USING (stream) ORDER BY stream`
  );
  const rows = query.all() as unknown as StreamSessionRow[];
  return rows.map(toStreamSession);
}

export function saveStreamSession(database: DatabaseSync, session: StreamSession): void {
  const save = database.prepare(
    `INSERT OR REPLACE INTO stream_sessions (${SESSION_COLUMNS}) VALUES (?, ?, ?, ?, ?)`
  );
  const wasWorking = Number(session.wasWorking);
  const isReconnectWaiting = Number(session.isReconnectWaiting);
  save.run(session.stream, session.tag, session.sessionId, wasWorking, isReconnectWaiting);
  saveSessionOptions(database, session);
}

export function saveWasWorking(
  database: DatabaseSync,
  { stream, wasWorking }: Pick<StreamSession, 'stream' | 'wasWorking'>
): void {
  const update = database.prepare('UPDATE stream_sessions SET was_working = ? WHERE stream = ?');
  const wasWorkingValue = Number(wasWorking);
  update.run(wasWorkingValue, stream);
}

export function saveReconnectWaiting(
  database: DatabaseSync,
  { stream, isReconnectWaiting }: Pick<StreamSession, 'stream' | 'isReconnectWaiting'>
): void {
  const update = database.prepare(
    'UPDATE stream_sessions SET is_reconnect_waiting = ? WHERE stream = ?'
  );
  const isWaitingValue = Number(isReconnectWaiting);
  update.run(isWaitingValue, stream);
}

export function removeStreamSession(database: DatabaseSync, stream: number): void {
  const remove = database.prepare('DELETE FROM stream_sessions WHERE stream = ?');
  remove.run(stream);
  removeSessionOptions(database, stream);
}

function saveSessionOptions(
  database: DatabaseSync,
  { stream, options }: Pick<StreamSession, 'stream' | 'options'>
): void {
  if (options === null) {
    removeSessionOptions(database, stream);
    return;
  }

  const save = database.prepare(
    'INSERT OR REPLACE INTO session_options (stream, model, effort) VALUES (?, ?, ?)'
  );
  save.run(stream, options.model, options.effort);
}

function removeSessionOptions(database: DatabaseSync, stream: number): void {
  const remove = database.prepare('DELETE FROM session_options WHERE stream = ?');
  remove.run(stream);
}

function toStreamSession(row: StreamSessionRow): StreamSession {
  const { model, effort } = row;
  return {
    stream: row.stream,
    tag: row.tag,
    sessionId: row.session_id,
    wasWorking: row.was_working === 1,
    isReconnectWaiting: row.is_reconnect_waiting === 1,
    options: model === null || effort === null ? null : { model, effort },
  };
}
