import { asClass } from 'awilix';

import type { AppContainer } from '../app.container';
import { RunningDeviceController } from './running-device.controller';
import type {
  RunningDeviceRepositoryInterface,
  RunningDeviceServiceInterface,
} from './running-device.domain';
import { RunningDeviceRepository } from './running-device.repository';
import { RunningDeviceService } from './running-device.service';

export interface RunningDeviceServices {
  runningDeviceController: RunningDeviceController;
  runningDeviceService: RunningDeviceServiceInterface;
  runningDeviceRepository: RunningDeviceRepositoryInterface;
}

export function addRunningDeviceServices(container: AppContainer): void {
  container.register({
    runningDeviceController: asClass(RunningDeviceController).singleton(),
    runningDeviceService: asClass(RunningDeviceService).scoped(),
    runningDeviceRepository: asClass(RunningDeviceRepository).scoped(),
  });
}
