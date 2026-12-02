import { defineConfig } from 'drizzle-kit';

import { parseMigrationDatabaseUrl } from './src/database/database-settings';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/schema.ts',
  out: './drizzle',
  dbCredentials: { url: parseMigrationDatabaseUrl(process.env) },
});
