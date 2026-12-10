import 'varlock/auto-load';

import { defineConfig } from 'drizzle-kit';

import { readMigrationUrl } from './src/app.config';

const migrationUrl = readMigrationUrl();

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/**/*.schema.ts',
  out: './drizzle',
  dbCredentials: { url: migrationUrl },
});
