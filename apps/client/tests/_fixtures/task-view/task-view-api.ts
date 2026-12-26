import { json } from 'node:stream/consumers';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { TaskViewApiClient } from '../../../src/task-view/api/task-view-api.client';
import { startHttpServer } from '../http-server';

export async function startTaskViewApi(
  status: number,
  answer: unknown,
  receive: (...call: unknown[]) => void
): Promise<TaskViewApiClient> {
  const origin = await startHttpServer(async (request, response) => {
    const body = await json(request);
    receive(request.url, request.headers['x-csrf-token'], body);
    response.writeHead(status, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ json: answer }));
  });
  const serverConnection = new ServerConnectionClient({
    serverOrigin: origin,
    requestTimeoutMilliseconds: 10_000,
    contractVersionCheck: new ContractVersionCheckClient(),
  });
  return new TaskViewApiClient({ serverConnection });
}
