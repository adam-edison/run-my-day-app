import { sql } from 'drizzle-orm';

import type {
  Database,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';
import type {
  MigratedAnnouncementMusic,
  MigratedAnnouncementSettings,
  MigratedStepSound,
} from './migrated-announcement.domain';

export class MigratedAnnouncementRepository {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async insertRoutine(userId: string, name: string): Promise<void> {
    await this.database.execute(
      sql`insert into "routine" ("user_id", "name") values (${userId}, ${name})`
    );
  }

  async insertTaskWithStep(userId: string, title: string): Promise<void> {
    await this.database.execute(
      sql`with "saved" as (
          insert into "task" ("user_id", "title", "status", "priority")
          values (${userId}, ${title}, 'ready', 'none') returning "id"
        )
        insert into "step" ("user_id", "task_id", "position", "title", "estimate_seconds", "loop_count", "wait_for_done", "status")
        select ${userId}, "id", 0, ${title}, 300, 1, false, 'ready' from "saved"`
    );
  }

  async findStepSounds(userId: string): Promise<MigratedStepSound[]> {
    const result = await this.database.execute<MigratedStepSound>(
      sql`select "step"."title", "step_sound"."type", "step_sound"."position",
          "step_sound"."id" = "step"."id" as "hasIdOfStep"
        from "step"
        left join "step_sound" on "step_sound"."step_id" = "step"."id"
        where "step"."user_id" = ${userId}`
    );
    return result.rows;
  }

  async findSettings(userId: string): Promise<MigratedAnnouncementSettings[]> {
    const result = await this.database.execute<MigratedAnnouncementSettings>(
      sql`select "step"."announces_start" as "stepStart",
          "task"."announces_resuming" as "resuming",
          "routine"."announces_start" as "routineStart",
          "routine"."announces_end" as "routineEnd"
        from "task"
        join "step" on "step"."task_id" = "task"."id"
        join "routine" on "routine"."user_id" = "task"."user_id"
        where "task"."user_id" = ${userId}`
    );
    return result.rows;
  }

  async setLoweredMusicPercent(userId: string, percent: number): Promise<void> {
    await this.database.execute(
      sql`update "routine" set "lowered_music_percent" = ${percent} where "user_id" = ${userId}`
    );
  }

  async findAnnouncementMusic(userId: string): Promise<MigratedAnnouncementMusic[]> {
    const result = await this.database.execute<MigratedAnnouncementMusic>(
      sql`select "name", "announcement_music" as "announcementMusic",
          "lowered_music_percent" as "loweredMusicPercent", "rewinds_music" as "rewindsMusic"
        from "routine" where "user_id" = ${userId}`
    );
    return result.rows;
  }
}
