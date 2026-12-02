import { z } from 'zod';

import { parseSettings, portSchema, requiredTextSchema } from '../settings';

const backupSettingsSchema = z.object({
  BACKUP_DIRECTORY: requiredTextSchema,
  BACKUP_PUBLIC_KEY: z.string().startsWith('age1'),
  DATABASE_HOST: requiredTextSchema,
  DATABASE_PORT: portSchema,
  DATABASE_NAME: requiredTextSchema,
  DATABASE_OWNER_USER: requiredTextSchema,
  DATABASE_OWNER_PASSWORD: requiredTextSchema,
});

export interface BackupSettings {
  directory: string;
  publicKey: string;
  databaseName: string;
  databaseEnv: NodeJS.ProcessEnv;
}

export function parseBackupSettings(env: NodeJS.ProcessEnv): BackupSettings {
  const settings = parseSettings(backupSettingsSchema, env);
  const databaseEnv = {
    PATH: env.PATH,
    PGHOST: settings.DATABASE_HOST,
    PGPORT: String(settings.DATABASE_PORT),
    PGDATABASE: settings.DATABASE_NAME,
    PGUSER: settings.DATABASE_OWNER_USER,
    PGPASSWORD: settings.DATABASE_OWNER_PASSWORD,
  };

  return {
    directory: settings.BACKUP_DIRECTORY,
    publicKey: settings.BACKUP_PUBLIC_KEY,
    databaseName: settings.DATABASE_NAME,
    databaseEnv,
  };
}
