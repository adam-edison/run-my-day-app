export type HealthCheckResult = { type: 'running'; version: string } | { type: 'unreachable' };

export interface HealthApiInterface {
  checkHealth(signal: AbortSignal): Promise<HealthCheckResult>;
}

export interface HealthContents {
  version: string | null;
  error: unknown;
}

export type HealthEvent =
  | { type: 'serverRunning'; version: string }
  | { type: 'serverUnreachable' }
  | { type: 'checkFailed'; error: unknown };

export interface HealthMachineTypes {
  context: HealthContents;
  events: HealthEvent;
}

export interface HealthPieceInput {
  context: HealthContents;
  event: HealthEvent;
}

export const initialHealthContents: HealthContents = {
  version: null,
  error: null,
};
