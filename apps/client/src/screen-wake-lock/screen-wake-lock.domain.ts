export interface HeldScreenWakeLock {
  release(): void;
}

export interface ScreenKeeping {
  held: HeldScreenWakeLock | null;
  isStopped: boolean;
  setIsRefused: (isRefused: boolean) => void;
}

export interface ScreenWakeLockInterface {
  keepScreenOn(): Promise<HeldScreenWakeLock | null>;
  onPageShown(listener: () => void): () => void;
}

export interface KeptScreenOnInput {
  isRunGoing: boolean;
  isRunPageShown: boolean;
}

export interface KeptScreenOn {
  isOn: boolean;
  isRefused: boolean;
  toggle(): void;
}

export interface KeepScreenOnButtonProps {
  screenOn: KeptScreenOn;
}
