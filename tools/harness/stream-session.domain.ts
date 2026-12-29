const START_UP_MILLISECONDS = 60_000;
const CONNECT_MILLISECONDS = 300_000;

export const STREAM_TAG_VARIABLE = 'RUN_MY_DAY_STREAM_TAG';
export const HARNESS_FOLDER_VARIABLE = 'RUN_MY_DAY_HARNESS_FOLDER';

export const EFFORT_LEVELS = ['low', 'medium', 'high', 'xhigh', 'max'] as const;

export interface SessionOptions {
  model: string;
  effort: (typeof EFFORT_LEVELS)[number];
}

export interface ClaudeSession {
  id: string;
  sessionId: string;
  name: string;
  folder: string;
  pid: number | undefined;
  isWorking: boolean;
  isDone: boolean | undefined;
  hasBackgroundWork: boolean;
  startedAt: number;
}

export interface StreamSession {
  stream: number;
  tag: string;
  sessionId: string | null;
  wasWorking: boolean;
  isReconnectWaiting: boolean;
  options: SessionOptions | null;
}

export type StartedSession = StreamSession & { sessionId: string };

export interface StreamWithSession {
  saved: StartedSession;
  session: ClaudeSession | undefined;
}

export interface SessionLaunch {
  folder: string;
  name: string;
  tag: string;
  options: SessionOptions;
  resumedSessionId?: string;
  message?: string;
}

export interface SessionView {
  session: ClaudeSession | undefined;
  isConnected: boolean;
  isReconnectWaiting: boolean;
  now: number;
}

export function isStarted(session: StreamSession): session is StartedSession {
  return session.sessionId !== null;
}

export function hasSameOptions(started: SessionOptions | null, wanted: SessionOptions): boolean {
  return started?.model === wanted.model && started.effort === wanted.effort;
}

export type SessionStep = 'leave' | 'wake' | 'restart';

export function chooseSessionStep(view: SessionView): SessionStep {
  const { session, isConnected, isReconnectWaiting, now } = view;

  if (session === undefined) {
    return 'wake';
  }

  const age = now - session.startedAt;

  if (session.pid === undefined) {
    return session.isWorking && age < START_UP_MILLISECONDS ? 'leave' : 'wake';
  }

  if (session.isWorking) {
    return 'leave';
  }

  if (isReconnectWaiting) {
    return 'restart';
  }

  return isConnected || age < CONNECT_MILLISECONDS ? 'leave' : 'restart';
}

export type StreamStep = SessionStep | 'deliver';

export function chooseStepWithMessage(
  step: SessionStep,
  { session, hasMessage }: { session: ClaudeSession | undefined; hasMessage: boolean }
): StreamStep {
  if (!hasMessage) {
    return step;
  }

  const isIdle = session?.pid !== undefined && !session.isWorking;
  return step === 'wake' || (step === 'leave' && isIdle) ? 'deliver' : step;
}
