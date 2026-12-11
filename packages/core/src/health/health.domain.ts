export type HealthCheckResult = { type: 'running'; version: string } | { type: 'unreachable' };

export interface HealthApiInterface {
  checkHealth(signal: AbortSignal): Promise<HealthCheckResult>;
}

export interface HealthContents {
  version: string | null;
  error: unknown;
}

export interface HealthMachineTypes {
  context: HealthContents;
}

export const initialHealthContents: HealthContents = {
  version: null,
  error: null,
};
