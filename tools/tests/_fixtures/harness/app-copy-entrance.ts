import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import { onTestFinished, vi } from 'vitest';

import { writeEntranceCommand } from '../../../harness/app-copy-entrance';

export interface OpenEntrance {
  address: string;
  port: number;
}

interface EventStream {
  readNext: () => Promise<string>;
  close: () => Promise<void>;
}

export async function startEntrance(
  appVersion: string,
  answer: RequestListener
): Promise<OpenEntrance> {
  const app = createServer(answer);
  const appPort = await listen(app);
  onTestFinished(() => closeServer(app));
  return startEntranceTo(appPort, appVersion);
}

export async function startEntranceWithoutApp(appVersion: string): Promise<OpenEntrance> {
  const appPort = await findFreePort();
  return startEntranceTo(appPort, appVersion);
}

export async function openEventStream(address: string): Promise<EventStream> {
  const { body } = await fetch(address);

  if (body === null) {
    throw new Error(`${address} gave no stream`);
  }

  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  return {
    readNext: async () => {
      const { value } = await reader.read();
      return value ?? '';
    },
    close: () => reader.cancel(),
  };
}

async function startEntranceTo(appPort: number, appVersion: string): Promise<OpenEntrance> {
  const port = await findFreePort();
  const command = writeEntranceCommand({ port, appPort, appVersion });
  const program = spawn('bash', ['-c', `exec ${command}`], { stdio: 'inherit' });
  onTestFinished(async () => {
    program.kill();
    await once(program, 'close');
  });
  const address = `http://localhost:${port}`;
  await vi.waitFor(() => fetch(address), { timeout: 4000 });
  return { address, port };
}

async function findFreePort(): Promise<number> {
  const server = createServer();
  const port = await listen(server);
  await closeServer(server);
  return port;
}

async function listen(server: Server): Promise<number> {
  server.listen(0);
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  return port;
}

async function closeServer(server: Server): Promise<void> {
  server.close();
  server.closeAllConnections();
  await once(server, 'close');
}
