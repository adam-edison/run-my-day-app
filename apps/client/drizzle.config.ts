import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  driver: 'expo',
  schema: './src/device-data/device-data.schema.ts',
  out: './drizzle',
});
