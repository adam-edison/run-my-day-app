export interface ClockClientInterface {
  now(): Date;
}

export interface MinuteTimer {
  timeout: ReturnType<typeof setTimeout> | undefined;
}
