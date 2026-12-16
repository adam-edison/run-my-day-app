import { resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const [worktree, portText] = process.argv.slice(2);
const port = Number(portText);
if (!worktree || !port) {
  throw new Error('Usage: tsx start-copy.ts <worktree folder> <port>');
}

const root = resolve(worktree);
const fixtures = `${root}/apps/server/tests/_fixtures`;
const { startTestPostgres } = await import(`${fixtures}/database/test-postgres.ts`);
const { migrateTestDatabase } = await import(`${fixtures}/database/prepare-test-database.ts`);
const { createServerEnv, startServerChild } = await import(`${fixtures}/server-child.ts`);

const baseUrl = `http://localhost:${port}`;
const postgres = await startTestPostgres();
await migrateTestDatabase(postgres.settings);

const env = {
  ...createServerEnv(postgres.settings, { port, baseUrl }),
  WEB_DIRECTORY: `${root}/apps/client/dist`,
  AUTHENTICATION_SIGN_UPS_PER_HOUR: '100',
  ...Object.fromEntries(
    Object.entries(process.env).filter(([name]) => /^(GOOGLE_|CALENDAR_)/.test(name))
  ),
};
const child = startServerChild(env, 'inherit');

async function stop(): Promise<void> {
  child.kill('SIGTERM');
  await postgres.stop();
  process.exit(0);
}
process.on('SIGTERM', stop);
process.on('SIGINT', stop);

for (let attempt = 0; attempt < 60; attempt += 1) {
  const health = await fetch(`${baseUrl}/api/health`).catch(() => undefined);
  if (health?.ok) {
    break;
  }
  await sleep(500);
}

const signUp = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
  method: 'POST',
  headers: { Origin: baseUrl, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'Hand Test',
    email: 'hand-test@example.com',
    password: 'a-long-test-password',
  }),
});
console.log(`COPY READY ${baseUrl} sign-up ${signUp.status}`);
