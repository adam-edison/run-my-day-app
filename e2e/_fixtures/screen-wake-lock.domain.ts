export type ScreenWakeLockMode = 'allowed' | 'refused';

export interface WatchedPage {
  screenWakeLocks: WakeLockSentinel[];
}
