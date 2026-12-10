import { healthContract } from './health.contract';
import { taskContract } from './task.contract';

export { type HealthReport, healthOutputSchema } from './health.domain';

export const contract = {
  health: healthContract,
  tasks: taskContract,
};
