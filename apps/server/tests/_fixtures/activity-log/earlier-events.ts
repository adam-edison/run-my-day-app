import { sql } from 'drizzle-orm';

import type { DatabaseTestSettings } from '../database/database.domain';
import { changeAsOwner } from '../database/owner-database';

export async function moveTaskEventsBack(
  settings: DatabaseTestSettings,
  { titleStart, days }: { titleStart: string; days: number }
): Promise<void> {
  await changeAsOwner(settings, async database => {
    await database.execute(sql`
      update activity_log
      set occurred_at = occurred_at - make_interval(days => ${days})
      where item_id in (select id from task where starts_with(title, ${titleStart}))
    `);
  });
}
