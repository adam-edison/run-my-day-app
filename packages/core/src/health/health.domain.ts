export type HealthCheckResult = { kind: 'running'; version: string } | { kind: 'unreachable' };

export interface HealthApiInterface {
  checkHealth(signal: AbortSignal): Promise<HealthCheckResult>;
}

type HealthPhase = 'checking' | 'running' | 'unreachable' | 'failed';

export interface HealthContents {
  version: string | null;
  error: unknown;
}

export interface HealthState extends HealthContents {
  phase: HealthPhase;
}

export interface HealthStore {
  getSnapshot(): HealthState;
  subscribe(listener: () => void): () => void;
}

export interface HealthMachineTypes {
  context: HealthContents;
}

export const initialHealthContents: HealthContents = {
  version: null,
  error: null,
};
