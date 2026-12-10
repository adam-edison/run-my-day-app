import { healthContract } from './health.contract';

export type { HealthReport } from './health.domain';

export const contract = {
  health: healthContract,
};
