import { randomUUID } from 'node:crypto';
import { existsSync, realpathSync } from 'node:fs';

import { endBackgroundWork, isSessionBusy } from './background-work';
import {
  isConnectedToPhone,
  launchSession,
  listClaudeSessions,
  restartSession,
  wakeSession,
} from './claude-sessions';
import { HARNESS_LINE } from './hand-tests/hand-test-message.domain';
import { describeTicket, type Harness, type HeldTicket } from './harness.domain';
import { HarnessError } from './harness.error';
import { readPlaces } from './place-store';
import { listHeldTickets, withProgressStore } from './progress-store';
import {
  listStreamSessions,
  saveReconnectWaiting,
  saveStreamSession,
  saveWasWorking,
} from './session-store';
import { stopRunningSession, stopTaggedPrograms } from './stop-streams';
import { toCloneFolder } from './stream-clones';
import {
  chooseSessionStep,
  hasSameOptions,
  isStarted,
  type ClaudeSession,
  type SessionStep,
  type StartedSession,
  type StreamSession,
  type StreamWithSession,
} from './stream-session.domain';

const CONTINUE_MESSAGE = `Continue the work that the restart interrupted. ${HARNESS_LINE}`;

export async function readStreams(harness: Harness): Promise<StreamWithSession[]> {
  const sessions = await listClaudeSessions(harness);
  const savedSessions = withProgressStore(harness.databasePath, listStreamSessions);
  return savedSessions.flatMap(saved => {
    if (isStarted(saved) && saved.options !== null) {
      const session = sessions.find(({ sessionId }) => sessionId === saved.sessionId);
      return [{ saved, session }];
    }

    return findUnconfirmedStream(harness, saved, sessions);
  });
}

export async function readPlacedStreams(harness: Harness): Promise<StreamWithSession[]> {
  const placed = new Set(readPlaces(harness).map(place => place.stream));
  const streams = await readStreams(harness);
  return streams.filter(({ saved }) => placed.has(saved.stream));
}

export async function startStreamSession(harness: Harness, held: HeldTicket): Promise<void> {
  const { stream, ticketNumber } = held;
  const tag = randomUUID();
  const { sessions: options } = harness.settings;
  const unstarted = { stream, tag, wasWorking: true, isReconnectWaiting: false };
  saveSession(harness, { ...unstarted, sessionId: null, options: null });

  const sessionId = await launchSession(harness, {
    folder: toCloneFolder(harness, stream),
    name: nameSession(harness, stream),
    tag,
    options,
    message: `/next-ticket ${ticketNumber}`,
  });
  saveSession(harness, { ...unstarted, sessionId, options });
}

export function saveRunningWork(harness: Harness, { saved, session }: StreamWithSession): void {
  if (session?.pid === undefined) {
    return;
  }

  const { stream } = saved;
  const wasWorking = session.isWorking;
  withProgressStore(harness.databasePath, database =>
    saveWasWorking(database, { stream, wasWorking })
  );
}

export async function chooseStreamStep(
  harness: Harness,
  { saved, session }: StreamWithSession
): Promise<SessionStep> {
  const pid = session?.pid;
  const isConnected = pid !== undefined && (await isConnectedToPhone(harness, pid));
  const { isReconnectWaiting } = saved;
  return chooseSessionStep({ session, isConnected, isReconnectWaiting, now: Date.now() });
}

export async function takeStreamStep(
  harness: Harness,
  { saved, session }: StreamWithSession,
  step: SessionStep
): Promise<void> {
  if (step === 'leave') {
    return;
  }

  if (step === 'restart' && session !== undefined) {
    await restartSession(harness, session);
  } else {
    await wakeStreamSession(harness, saved);
  }

  clearReconnectWaiting(harness, saved.stream);
}

export async function deliverMessage(
  harness: Harness,
  saved: StartedSession,
  message: string
): Promise<'delivered' | 'busy'> {
  const sessions = await listClaudeSessions(harness);
  const session = sessions.find(listed => listed.sessionId === saved.sessionId);
  const isRunning = session?.pid !== undefined;

  if (isRunning && (await isSessionBusy(harness, session))) {
    return 'busy';
  }

  const problem = session === undefined ? undefined : await stopRunningSession(harness, session);

  if (problem !== undefined) {
    throw new HarnessError(`its session ${problem}`);
  }

  const wasWorking = !isRunning && saved.wasWorking;
  const isInterrupted = isRunning && session.hasBackgroundWork;
  const text = isInterrupted ? await endBackgroundWork(harness, saved.tag, message) : message;
  await wakeStreamSession(harness, { ...saved, wasWorking }, text);
  clearReconnectWaiting(harness, saved.stream);
  return 'delivered';
}

function clearReconnectWaiting(harness: Harness, stream: number): void {
  withProgressStore(harness.databasePath, database =>
    saveReconnectWaiting(database, { stream, isReconnectWaiting: false })
  );
}

async function wakeStreamSession(
  harness: Harness,
  saved: StartedSession,
  newMessage?: string
): Promise<void> {
  const { stream, tag, sessionId, wasWorking } = saved;
  const folder = toCloneFolder(harness, stream);
  const messages = [wasWorking ? CONTINUE_MESSAGE : undefined, newMessage];
  const message = joinMessages(messages);
  const sessions = await listClaudeSessions(harness);
  const session = sessions.find(listed => listed.sessionId === sessionId);

  if (session?.pid !== undefined) {
    if (newMessage !== undefined) {
      throw new HarnessError('its session still runs, so the new message waits for the next check');
    }

    return;
  }

  if (wasWorking) {
    await stopTaggedPrograms(harness, programTag => programTag === tag);
  }

  const { sessions: options } = harness.settings;

  if (session !== undefined && hasSameOptions(saved.options, options)) {
    await wakeSession(harness, session, { folder, message });
    return;
  }

  saveSession(harness, { ...saved, options: null });
  const name = nameSession(harness, stream);
  const launch = { folder, name, tag, options, resumedSessionId: sessionId, message };
  const resumedId = await launchSession(harness, launch);
  saveSession(harness, { ...saved, sessionId: resumedId, options });
}

function findUnconfirmedStream(
  harness: Harness,
  saved: StreamSession,
  sessions: ClaudeSession[]
): StreamWithSession[] {
  const session = findNewestSession(harness, saved, sessions);

  if (session === undefined) {
    return isStarted(saved) ? [{ saved, session }] : [];
  }

  const found = { ...saved, sessionId: session.sessionId };

  if (saved.sessionId === null) {
    saveSession(harness, found);
  }

  return [{ saved: found, session }];
}

function findNewestSession(
  harness: Harness,
  { stream, sessionId }: StreamSession,
  sessions: ClaudeSession[]
): ClaudeSession | undefined {
  const cloneFolder = toCloneFolder(harness, stream);
  const folder = existsSync(cloneFolder) ? realpathSync(cloneFolder) : cloneFolder;
  const name = nameSession(harness, stream);
  const candidates = sessions.filter(
    listed => listed.sessionId === sessionId || (listed.folder === folder && listed.name === name)
  );
  const newestFirst = candidates.sort((first, second) => second.startedAt - first.startedAt);
  return newestFirst[0];
}

function joinMessages(messages: (string | undefined)[]): string | undefined {
  const filled = messages.filter(message => message !== undefined);
  return filled.length === 0 ? undefined : filled.join('\n\n');
}

function nameSession(harness: Harness, stream: number): string {
  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const held = heldTickets.find(ticket => ticket.stream === stream);
  return held === undefined
    ? `Stream ${stream}`
    : describeTicket(held.ticketNumber, held.ticketTitle);
}

function saveSession(harness: Harness, session: StreamSession): void {
  withProgressStore(harness.databasePath, database => saveStreamSession(database, session));
}
