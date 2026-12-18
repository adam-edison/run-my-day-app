import type { ChildProcess } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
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
const { startTestImageStorage } = await import(`${fixtures}/image-storage/test-image-storage.ts`);

const baseUrl = `http://localhost:${port}`;
const copiesFolder = '/tmp/test-copy/copies';
const copyFile = `${copiesFolder}/${port}.json`;

interface TestContainer {
  settings: unknown;
  stop: () => Promise<void>;
}

let postgres: TestContainer = await startTestPostgres();
let imageStorage: TestContainer = await startTestImageStorage();
let child: ChildProcess = await startServer();
await signUp();
mkdirSync(copiesFolder, { recursive: true });
writeFileSync(copyFile, JSON.stringify({ pid: process.pid, worktree: root, port }));
console.log(`COPY READY ${baseUrl}`);

function passedSettings(): Record<string, string | undefined> {
  const hasTailscale = Boolean(process.env.TAILSCALE_HOST && process.env.TAILSCALE_HTTPS_PORT);
  const pattern = hasTailscale ? /^(GOOGLE_|CALENDAR_|TAILSCALE_)/ : /^(GOOGLE_|CALENDAR_)/;
  return Object.fromEntries(Object.entries(process.env).filter(([name]) => pattern.test(name)));
}

async function startServer(): Promise<ChildProcess> {
  await migrateTestDatabase(postgres.settings);
  const env = {
    ...createServerEnv(postgres.settings, imageStorage.settings, { port, baseUrl }),
    WEB_DIRECTORY: `${root}/apps/client/dist`,
    AUTHENTICATION_SIGN_UPS_PER_HOUR: '100',
    ...passedSettings(),
  };
  const server = startServerChild(env, 'inherit');
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const health = await fetch(`${baseUrl}/api/health`).catch(() => undefined);
    if (health?.ok) {
      return server;
    }
    await sleep(500);
  }
  throw new Error(`The copy at ${baseUrl} did not answer its health check.`);
}

async function signUp(): Promise<void> {
  const response = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
    method: 'POST',
    headers: { Origin: baseUrl, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Hand Test',
      email: 'hand-test@example.com',
      password: 'a-long-test-password',
    }),
  });
  console.log(`COPY SIGN-UP ${baseUrl} ${response.status}`);
}

async function stopServer(): Promise<void> {
  const exited = new Promise(done => child.once('exit', done));
  child.kill('SIGTERM');
  await exited;
}

async function restart(): Promise<void> {
  await stopServer();
  try {
    child = await startServer();
    console.log(`COPY UPDATED ${baseUrl}, data kept`);
  } catch (error) {
    console.log(`COPY RESET ${baseUrl}: ${String(error)}`);
    await postgres.stop();
    await imageStorage.stop();
    postgres = await startTestPostgres();
    imageStorage = await startTestImageStorage();
    child = await startServer();
    await signUp();
    console.log(`COPY UPDATED ${baseUrl}, fresh database`);
  }
}

async function stop(): Promise<void> {
  rmSync(copyFile, { force: true });
  child.kill('SIGTERM');
  await postgres.stop();
  await imageStorage.stop();
  process.exit(0);
}

process.on('SIGUSR2', () => void restart());
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
