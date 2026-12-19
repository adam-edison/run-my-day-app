import { sql } from 'drizzle-orm';

import type { DatabaseTestSettings } from '../database/database.domain';
import { toOwnerTestConfig } from '../server-config';
import { DatabaseClient } from '../../../src/database/database.client';
import { DatabasePoolClient } from '../../../src/database/database-pool.client';
import { LoggerClientFake } from '../../_fakes/logging/logger-client.fake';

export async function copyTaskAsNumberedTasks(
  settings: DatabaseTestSettings,
  { sourceTitle, count }: { sourceTitle: string; count: number }
): Promise<void> {
  const config = toOwnerTestConfig(settings);
  const databasePoolClient = new DatabasePoolClient({ loggerClient: new LoggerClientFake() });
  const databaseClient = new DatabaseClient({ config, databasePoolClient });

  try {
    await databaseClient.database.transaction(async transaction => {
      await transaction.execute(sql`
        create temporary table numbered_task on commit drop as
        select gen_random_uuid() as id, source.id as source_id, number
        from task as source, generate_series(1, ${count}) as number
        where source.title = ${sourceTitle}
      `);
      await transaction.execute(sql`
        insert into task (id, created_at, updated_at, user_id, title, status, priority)
        select numbered_task.id,
          source.created_at - make_interval(secs => ${count} - numbered_task.number + 1),
          source.updated_at,
          source.user_id,
          'Task ' || lpad(numbered_task.number::text, 4, '0'),
          source.status,
          source.priority
        from numbered_task
        join task as source on source.id = numbered_task.source_id
        order by numbered_task.number
      `);
      await transaction.execute(sql`
        insert into step (
          task_id, user_id, position, title, estimate_seconds, loop_count, wait_for_done, status
        )
        select numbered_task.id, step.user_id, step.position, step.title,
          step.estimate_seconds, step.loop_count, step.wait_for_done, step.status
        from numbered_task
        join step on step.task_id = numbered_task.source_id
      `);
      await transaction.execute(sql`delete from task where title = ${sourceTitle}`);
    });
  } finally {
    await databaseClient.close();
  }
}
