export interface DatabaseTestSettings {
  DATABASE_HOST: string;
  DATABASE_PORT: number;
  DATABASE_NAME: string;
  DATABASE_OWNER_USER: string;
  DATABASE_OWNER_PASSWORD: string;
  DATABASE_APP_USER: string;
  DATABASE_APP_PASSWORD: string;
  DATABASE_AUTH_USER: string;
  DATABASE_AUTH_PASSWORD: string;
}

export interface TestPostgres {
  settings: DatabaseTestSettings;
  stop: () => Promise<void>;
}

export type RoleSettings = Omit<
  DatabaseTestSettings,
  'DATABASE_HOST' | 'DATABASE_PORT' | 'DATABASE_NAME'
>;

interface MigrationJournalEntry {
  idx: number;
  tag: string;
}

export interface MigrationJournal {
  entries: MigrationJournalEntry[];
}

export interface QueryHook {
  hook: () => Promise<void>;
  hasRun: boolean;
}
