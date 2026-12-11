import { createMachineStore } from '../store/machine-store';
import type { HealthApiInterface, HealthStore } from './health.domain';
import { createHealthMachine } from './health.machine';

export function createHealthStore(healthApi: HealthApiInterface): HealthStore {
  const machine = createHealthMachine(healthApi);

  return createMachineStore(machine);
}
