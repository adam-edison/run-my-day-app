import { randomUUID } from 'node:crypto';

import {
  isConnectedToPhone,
  launchSession,
  listClaudeSessions,
  restartSession,
  stopSession,
  wakeSession,
} from './claude-sessions';
import { describeTicket, type Harness, type HeldTicket } from './harness.domain';
import { listHeldTickets, withProgressStore } from './progress-store';
import { findTaggedPrograms } from './running-program.domain';
import { listRunningPrograms, stopPrograms, waitForExit } from './running-programs';
import { listStreamSessions, removeStreamSession, saveStreamSession } from './session-store';
import { toCloneFolder } from './stream-clones';
import {
  chooseSessionStep,
  type ClaudeSession,
  type SessionStep,
  type StreamSession,
} from './stream-session.domain';

const SESSION_EXIT_LIMIT_MILLISECONDS = 10_000;
const CONTINUE_MESSAGE = 'Continue the work that the restart interrupted.';

export type StartedSession = StreamSession & { sessionId: string };

export function listStartedSessions(harness: Harness): StartedSession[] {
  const sessions = withProgressStore(harness.databasePath, listStreamSessions);
  return sessions.filter(isStarted);
}

export async function startStreamSession(harness: Harness, held: HeldTicket): Promise<void> {
  const { stream, ticketNumber, ticketTitle } = held;
  const tag = randomUUID();
  const unstarted = { stream, tag, wasWorking: false, isReconnectWaiting: false };
  saveSession(harness, { ...unstarted, sessionId: null });

  const sessionId = await launchSession(harness, {
    folder: toCloneFolder(harness, stream),
    name: describeTicket(ticketNumber, ticketTitle),
    tag,
    message: `/next-ticket ${ticketNumber}`,
  });
  saveSession(harness, { ...unstarted, sessionId, wasWorking: true });
}

export async function chooseStreamStep(
  harness: Harness,
  saved: StreamSession,
  session: ClaudeSession | undefined
): Promise<SessionStep> {
  const pid = session?.pid;
  const isConnected = pid !== undefined && (await isConnectedToPhone(harness, pid));
  const { isReconnectWaiting } = saved;
  return chooseSessionStep({ session, isConnected, isReconnectWaiting, now: Date.now() });
}

export async function takeStreamStep(
  harness: Harness,
  { saved, session, step }: { saved: StartedSession; session?: ClaudeSession; step: SessionStep }
): Promise<void> {
  if (step === 'restart' && session !== undefined) {
    await restartSession(harness, session);
  }

  if (step === 'wake') {
    await wakeStreamSession(harness, saved, session);
  }
}

export async function endStreamSession(harness: Harness, stream: number): Promise<void> {
  const sessions = withProgressStore(harness.databasePath, listStreamSessions);
  const saved = sessions.find(session => session.stream === stream);

  if (saved === undefined) {
    return;
  }

  withProgressStore(harness.databasePath, database => removeStreamSession(database, stream));

  try {
    await stopStreamSessions(harness, [saved]);
  } catch (error) {
    saveSession(harness, saved);
    throw error;
  }
}

export async function stopStreamSessions(harness: Harness, saved: StreamSession[]): Promise<void> {
  const sessionIds = new Set(saved.map(session => session.sessionId));
  const sessions = await listClaudeSessions(harness);
  const running = sessions.filter(
    session => session.pid !== undefined && sessionIds.has(session.sessionId)
  );
  await Promise.all(running.map(session => stopSession(harness, session)));

  const pids = running.flatMap(session => session.pid ?? []);
  await waitForExit(pids, SESSION_EXIT_LIMIT_MILLISECONDS);
  const tags = new Set(saved.map(session => session.tag));
  await stopTaggedPrograms(harness, tag => tags.has(tag));
}

export async function stopTaggedPrograms(
  harness: Harness,
  isWantedTag: (tag: string) => boolean
): Promise<number> {
  const programs = await listRunningPrograms(harness);
  const pids = findTaggedPrograms(programs, {
    harnessFolder: harness.repositoryFolder,
    isWantedTag,
  });
  await stopPrograms(pids);
  return pids.length;
}

async function wakeStreamSession(
  harness: Harness,
  saved: StartedSession,
  session: ClaudeSession | undefined
): Promise<void> {
  const { stream, tag, sessionId, wasWorking } = saved;
  const folder = toCloneFolder(harness, stream);
  const message = wasWorking ? CONTINUE_MESSAGE : undefined;

  if (session !== undefined) {
    await wakeSession(harness, { folder, sessionId, message });
    return;
  }

  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const held = heldTickets.find(ticket => ticket.stream === stream);
  const name =
    held === undefined ? `Stream ${stream}` : describeTicket(held.ticketNumber, held.ticketTitle);
  const launch = { folder, name, tag, resumedSessionId: sessionId, message };
  const resumedId = await launchSession(harness, launch);
  saveSession(harness, { ...saved, sessionId: resumedId });
}

function isStarted(session: StreamSession): session is StartedSession {
  return session.sessionId !== null;
}

function saveSession(harness: Harness, session: StreamSession): void {
  withProgressStore(harness.databasePath, database => saveStreamSession(database, session));
}
