import { asClass } from 'awilix';

import type { AppContainer } from '../app.container';
import {
  addRunningDeviceServices,
  type RunningDeviceServices,
} from '../running-device/running-device.container';
import { ChangeNoticeClient } from './change-notice.client';
import { DeviceSyncController } from './device-sync.controller';
import type { ChangeNoticeClientInterface } from './device-sync.domain';

export interface DeviceSyncServices extends RunningDeviceServices {
  deviceSyncController: DeviceSyncController;
  changeNoticeClient: ChangeNoticeClientInterface;
}

export function addDeviceSyncServices(container: AppContainer): void {
  addRunningDeviceServices(container);
  container.register({
    deviceSyncController: asClass(DeviceSyncController).singleton(),
    changeNoticeClient: asClass(ChangeNoticeClient).singleton(),
  });
}
