import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';

import type { Harness } from './harness.domain';
import { inTransaction, withProgressStore } from './progress-store';
import { listStreamSessions } from './session-store';
import {
  placeStreams,
  type Computer,
  type StreamNumbers,
  type StreamPlace,
} from './stream-place.domain';
import { STREAM_TAG_VARIABLE } from './stream-session.domain';

const PLACE_COLUMNS = 'stream, computer, app_copy_id, is_running';

interface SavedPlace extends StreamPlace {
  isRunning: boolean;
}

interface PlaceRow {
  stream: number;
  computer: Computer;
  app_copy_id: string;
  is_running: number;
}

export function readPlaces(harness: Harness): StreamPlace[] {
  const saved = listSavedPlaces(harness);

  if (saved.length === 0) {
    return savePlaces(harness, harness.settings.streams);
  }

  return saved.filter(place => place.isRunning).map(toStreamPlace);
}

export function listSavedPlaces(harness: Pick<Harness, 'databasePath'>): SavedPlace[] {
  return withProgressStore(harness.databasePath, readRows);
}

export function savePlaces(harness: Harness, numbers: StreamNumbers): StreamPlace[] {
  return withProgressStore(harness.databasePath, database =>
    inTransaction(database, () => {
      const before = readRows(database);
      const places = placeStreams(numbers).map(place => {
        const same = before.find(
          ({ stream, computer }) => stream === place.stream && computer === place.computer
        );
        return { ...place, appCopyId: same?.appCopyId ?? randomUUID() };
      });
      database.exec('UPDATE stream_places SET is_running = 0');
      places.forEach(place => savePlace(database, place));
      return places;
    })
  );
}

export function findOwnPlace(harness: Harness): StreamPlace | undefined {
  const ownStream = findOwnStream(harness);
  return readPlaces(harness).find(({ stream }) => stream === ownStream);
}

export function findOwnStream(harness: Harness): number | undefined {
  const tag = process.env[STREAM_TAG_VARIABLE];
  const sessions = withProgressStore(harness.databasePath, listStreamSessions);
  return sessions.find(session => session.tag === tag)?.stream;
}

export function renewAppCopy(database: DatabaseSync, stream: number): void {
  const update = database.prepare('UPDATE stream_places SET app_copy_id = ? WHERE stream = ?');
  const appCopyId = randomUUID();
  update.run(appCopyId, stream);
}

function savePlace(database: DatabaseSync, { stream, computer, appCopyId }: StreamPlace): void {
  const save = database.prepare(
    `INSERT OR REPLACE INTO stream_places (${PLACE_COLUMNS}) VALUES (?, ?, ?, 1)`
  );
  save.run(stream, computer, appCopyId);
}

function readRows(database: DatabaseSync): SavedPlace[] {
  const query = database.prepare(`SELECT ${PLACE_COLUMNS} FROM stream_places ORDER BY stream`);
  const rows = query.all() as unknown as PlaceRow[];
  return rows.map(row => ({
    stream: row.stream,
    computer: row.computer,
    appCopyId: row.app_copy_id,
    isRunning: row.is_running === 1,
  }));
}

function toStreamPlace({ stream, computer, appCopyId }: SavedPlace): StreamPlace {
  return { stream, computer, appCopyId };
}
