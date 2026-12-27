import { startWatching } from '../../../../../packages/core/tests/_fixtures/sync/started-change-stream';
import { startSync } from '../../../../../packages/core/tests/_fixtures/sync/sync-fakes';
import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { ChangeStreamClient } from '../../../src/device-data/api/change-stream.client';
import { SyncOutboxClient } from '../../../src/device-data/api/sync-outbox.client';
import { SyncServerClient } from '../../../src/device-data/api/sync-server.client';
import { createDeviceServerApis } from '../../../src/device-data/device-server-apis';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { openDeviceDatabase } from './device-database';
import { createOpenDeviceData, deviceMomentSource } from './open-device-data';

export async function startSyncedDevice(serverOrigin: string) {
  const serverConnection = new ServerConnectionClient({
    serverOrigin,
    clientId: 'phone',
    requestTimeoutMilliseconds: 10_000,
    contractVersionCheck: new ContractVersionCheckClient(),
  });
  const database = await openDeviceDatabase();
  const deviceData = createOpenDeviceData(database);
  const serverApis = createDeviceServerApis(serverConnection);
  const { clock } = deviceMomentSource;
  const syncServer = new SyncServerClient({ deviceData, serverApis, clock });
  const outbox = new SyncOutboxClient(deviceData);
  const sync = startSync(outbox, syncServer);
  const changeStream = new ChangeStreamClient({ serverConnection });
  const watch = startWatching(changeStream, () => {
    deviceData.notify('changeNoticed');
    sync.send({ type: 'changeNoticed' });
  });
  watch.send({ type: 'connectRequested' });
  const { store } = await deviceData.whenOpen();
  return { store };
}
