import { json } from 'node:stream/consumers';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { SyncServerClient } from '../../../src/device-data/api/sync-server.client';
import { createDeviceServerApis } from '../../../src/device-data/device-server-apis';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { startHttpServer } from '../http-server';
import { openDeviceDatabase } from './device-database';
import { createOpenDeviceData } from './open-device-data';

export async function startSyncServer(
  answer: (url: string | undefined, body: unknown) => Promise<{ status: number; body: unknown }>
): Promise<SyncServerClient> {
  const origin = await startHttpServer(async (request, response) => {
    const { status, body } = await answer(request.url, await json(request));
    response.writeHead(status, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(body));
  });
  const serverConnection = new ServerConnectionClient({
    serverOrigin: origin,
    requestTimeoutMilliseconds: 10_000,
    contractVersionCheck: new ContractVersionCheckClient(),
  });
  const serverApis = createDeviceServerApis(serverConnection);
  const database = await openDeviceDatabase();
  const deviceData = createOpenDeviceData(database);
  const clock = { now: () => new Date('2026-12-17T08:00:00.000Z') };
  return new SyncServerClient({ deviceData, serverApis, clock });
}

export function toError(status: number, code: string) {
  return { status, body: { json: { defined: false, code, status, message: code } } };
}
