import { asc, eq } from 'drizzle-orm';

import type { DeviceDatabase } from './device-data.domain';
import { deviceTaskValues } from './device-data.schema';
import { readAllRows } from './device-placed-tasks.helpers';

const SPEECH_PAGE_SIZE = 200;

export function readTaskSpeechTexts(database: DeviceDatabase): Map<string, string[]> {
  const byId = asc(deviceTaskValues.id);
  const rows = readAllRows(SPEECH_PAGE_SIZE, ({ start, end }) =>
    database
      .select({ id: deviceTaskValues.id, speechTexts: deviceTaskValues.speechTexts })
      .from(deviceTaskValues)
      .orderBy(byId)
      .limit(end - start)
      .offset(start)
      .all()
  );
  const pairs = rows.map(({ id, speechTexts }) => [id, speechTexts] as const);
  return new Map(pairs);
}

export function readSpeechTextsOfTask(database: DeviceDatabase, taskId: string): string[] {
  const isTask = eq(deviceTaskValues.id, taskId);
  const row = database
    .select({ speechTexts: deviceTaskValues.speechTexts })
    .from(deviceTaskValues)
    .where(isTask)
    .get();
  return row?.speechTexts ?? [];
}
