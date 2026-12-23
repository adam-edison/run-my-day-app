const START_UP_MILLISECONDS = 60_000;

export const STREAM_TAG_VARIABLE = 'RUN_MY_DAY_STREAM_TAG';
export const HARNESS_FOLDER_VARIABLE = 'RUN_MY_DAY_HARNESS_FOLDER';

export interface ClaudeSession {
  id: string;
  sessionId: string;
  pid: number | undefined;
  isWorking: boolean;
  startedAt: number;
}

export interface StreamSession {
  stream: number;
  tag: string;
  sessionId: string | null;
  wasWorking: boolean;
  isReconnectWaiting: boolean;
}

export interface SessionLaunch {
  folder: string;
  name: string;
  tag: string;
  resumedSessionId?: string;
  message?: string;
}

export interface SessionView {
  session: ClaudeSession | undefined;
  isConnected: boolean;
  isReconnectWaiting: boolean;
  now: number;
}

export type SessionStep = 'leave' | 'wake' | 'restart';

export function chooseSessionStep(view: SessionView): SessionStep {
  const { session, isConnected, isReconnectWaiting, now } = view;

  if (session === undefined) {
    return 'wake';
  }

  const isStartingUp = now - session.startedAt < START_UP_MILLISECONDS;

  if (session.pid === undefined) {
    return session.isWorking && isStartingUp ? 'leave' : 'wake';
  }

  if (session.isWorking) {
    return 'leave';
  }

  if (isReconnectWaiting) {
    return 'restart';
  }

  return isConnected || isStartingUp ? 'leave' : 'restart';
}
