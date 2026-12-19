import { json } from 'node:stream/consumers';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { DayAndTimeApiClient } from '../../../src/day-and-time/api/day-and-time-api.client';
import { SyncServerClient } from '../../../src/device-data/api/sync-server.client';
import type { DeviceDataInterface } from '../../../src/device-data/device-data.domain';
import { RoutineApiClient } from '../../../src/routine/api/routine-api.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { TaskApiClient } from '../../../src/task/api/task-api.client';
import { startHttpServer } from '../http-server';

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
  const serverApis = {
    taskApi: new TaskApiClient({ serverConnection }),
    routineApi: new RoutineApiClient({ serverConnection }),
    dayAndTimeApi: new DayAndTimeApiClient({ serverConnection }),
  };
  const deviceData = {} as DeviceDataInterface;
  const clock = { now: () => new Date('2026-12-17T08:00:00.000Z') };
  return new SyncServerClient({ deviceData, serverApis, clock });
}

export function toError(status: number, code: string) {
  return { status, body: { json: { defined: false, code, status, message: code } } };
}
