import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { TaskApiClient } from '../../../src/task/api/task-api.client';

export function openTaskApi(serverOrigin: string) {
  return new TaskApiClient({
    serverConnection: new ServerConnectionClient({
      serverOrigin,
      requestTimeoutMilliseconds: 10_000,
      contractVersionCheck: new ContractVersionCheckClient(),
    }),
  });
}
