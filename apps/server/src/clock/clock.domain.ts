export interface ClockClientInterface {
  now(): Date;
}

export interface MaintenanceClockClientInterface extends ClockClientInterface {
  waitForNextHour(): Promise<void>;
  waitForMilliseconds(milliseconds: number): Promise<void>;
}
