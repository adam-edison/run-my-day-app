export type ScreenWakeLockMode = 'allowed' | 'refused' | 'missing';

export interface WatchedPage {
  screenWakeLocks: WakeLockSentinel[];
}
