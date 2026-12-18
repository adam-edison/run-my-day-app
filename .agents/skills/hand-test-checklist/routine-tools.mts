import { execFile, spawn, type ChildProcess, type StdioOptions } from 'node:child_process';
import { closeSync, existsSync, openSync, readFileSync } from 'node:fs';
import { createConnection } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import { promisify } from 'node:util';
import type { Places } from './hand-tests.mts';
import type { CopyStart, Tools } from './routine.mts';

const DEV_PORT = 3100;
const START_COPY_SCRIPT = new URL('./start-copy.mts', import.meta.url).pathname;
const runFile = promisify(execFile);

export function realTools(places: Places): Tools {
  let devServer: ChildProcess | undefined;
  return {
    run: async (command, commandArguments, folder) => {
      const options = { cwd: folder, encoding: 'utf8' as const, maxBuffer: 64 * 1024 * 1024 };
      const { stdout } = await runFile(command, commandArguments, options);
      return stdout.trim();
    },
    stopCopy,
    startCopy,
    restartDevServer: async () => {
      const hadServer = Boolean(devServer);
      if (devServer) await stopChild(devServer);
      if (await isPortInUse(DEV_PORT)) {
        return hadServer
          ? `port ${DEV_PORT} did not free within 15 seconds of stopping its server`
          : `port ${DEV_PORT} is in use by a server the checklist server did not start`;
      }
      const output = openSync(places.devLogFile, 'a');
      const stdio: StdioOptions = ['ignore', output, output];
      devServer = spawn('npm', ['run', 'start:server'], { cwd: places.mainCheckout, stdio });
      closeSync(output);
      return (await waitForHealth()) ? '' : `port ${DEV_PORT} did not answer its health check`;
    },
    log: line => console.log(line),
  };
}

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function stopCopy(pid: number): Promise<void> {
  process.kill(pid, 'SIGTERM');
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (!isRunning(pid)) return;
    await sleep(500);
  }
  throw new Error(`The copy process ${pid} did not stop within a minute.`);
}

export async function startCopy({ worktree, port, logFile }: CopyStart): Promise<boolean> {
  const output = openSync(logFile, 'w');
  const tsx = `${worktree}/node_modules/.bin/tsx`;
  const stdio: StdioOptions = ['ignore', output, output];
  const options = { cwd: worktree, detached: true, stdio };
  const child = spawn(tsx, [START_COPY_SCRIPT, worktree, String(port)], options);
  closeSync(output);
  child.unref();
  let hasExited = false;
  child.on('exit', () => (hasExited = true));
  for (let attempt = 0; attempt < 360 && !hasExited; attempt += 1) {
    if (existsSync(logFile) && readFileSync(logFile, 'utf8').includes('COPY READY')) return true;
    await sleep(500);
  }
  if (!hasExited && child.pid) process.kill(-child.pid, 'SIGTERM');
  return false;
}

async function stopChild(child: ChildProcess): Promise<void> {
  if (child.exitCode === null && child.signalCode === null) {
    const exited = new Promise(done => child.once('exit', done));
    child.kill('SIGTERM');
    await exited;
  }
  for (let attempt = 0; attempt < 30 && (await isPortInUse(DEV_PORT)); attempt += 1) {
    await sleep(500);
  }
}

function isPortInUse(port: number): Promise<boolean> {
  return new Promise(done => {
    const socket = createConnection({ port, host: 'localhost' });
    socket.once('connect', () => {
      socket.end();
      done(true);
    });
    socket.once('error', () => done(false));
  });
}

async function waitForHealth(): Promise<boolean> {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const health = await fetch(`http://localhost:${DEV_PORT}/api/health`).catch(() => undefined);
    if (health?.ok) return true;
    await sleep(1000);
  }
  return false;
}
