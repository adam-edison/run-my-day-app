import { asClass } from 'awilix';

import type { AppContainer } from '../app.container';
import { ChangeNoticeClient } from './change-notice.client';
import { DeviceSyncController } from './device-sync.controller';
import type { ChangeNoticeClientInterface } from './device-sync.domain';

export interface DeviceSyncServices {
  deviceSyncController: DeviceSyncController;
  changeNoticeClient: ChangeNoticeClientInterface;
}

export function addDeviceSyncServices(container: AppContainer): void {
  container.register({
    deviceSyncController: asClass(DeviceSyncController).singleton(),
    changeNoticeClient: asClass(ChangeNoticeClient).singleton(),
  });
}
