import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { Harness } from './harness.domain';
import { HarnessError } from './harness.error';
import { runOutsideProgram } from './outside-program';
import {
  HARNESS_FOLDER_VARIABLE,
  STREAM_TAG_VARIABLE,
  type ClaudeSession,
  type SessionLaunch,
} from './stream-session.domain';

const DOPPLER_SETTINGS = { DOPPLER_PROJECT: 'run-my-day', DOPPLER_CONFIG: 'dev' };
const CHATS_ADDRESS = 'https://claude.ai/code';
const PRINTED_ID = /backgrounded · ([0-9a-f]+)/;
const UNREADABLE_LIST = 'Cannot read the sessions that claude lists';
const DONE_STATES = new Map<unknown, boolean>([
  ['done', true],
  ['blocked', false],
]);

interface ListedSession {
  id?: unknown;
  sessionId?: unknown;
  name?: unknown;
  cwd?: unknown;
  pid?: unknown;
  kind?: unknown;
  state?: unknown;
  status?: unknown;
  startedAt?: unknown;
}

export async function listClaudeSessions({
  claude,
}: Pick<Harness, 'claude'>): Promise<ClaudeSession[]> {
  const output = await runOutsideProgram(claude, ['agents', '--json', '--all']);
  const listed = parseSessions(output);
  const background = listed.filter(session => session.kind === 'background');
  return background.map(toClaudeSession);
}

export async function launchSession(harness: Harness, launch: SessionLaunch): Promise<string> {
  const { folder, name, tag, options, resumedSessionId, message } = launch;
  const resumeArgs = resumedSessionId === undefined ? [] : ['--resume', resumedSessionId];
  const harnessFolder = { [HARNESS_FOLDER_VARIABLE]: harness.repositoryFolder };
  const environment = { [STREAM_TAG_VARIABLE]: tag, ...harnessFolder, ...DOPPLER_SETTINGS };
  const settings = JSON.stringify({ env: environment });
  const nameArgs = ['--remote-control', name, '--name', name];
  const modelArgs = ['--model', options.model, '--effort', options.effort];
  const optionArgs = [...nameArgs, '--settings', settings, ...modelArgs];
  const messageArgs = message === undefined ? [] : [message];
  const launchArgs = ['--bg', ...resumeArgs, ...optionArgs, ...messageArgs];

  const output = await runOutsideProgram(harness.claude, launchArgs, folder);
  const sessions = await listClaudeSessions(harness);
  const launched = sessions.find(session => session.id === readPrintedId(output));

  if (launched === undefined) {
    throw new HarnessError(`claude started "${name}" but does not list it`);
  }

  return launched.sessionId;
}

export async function wakeSession(
  harness: Harness,
  session: ClaudeSession,
  { folder, message }: { folder: string; message?: string }
): Promise<void> {
  const messageArgs = message === undefined ? [] : [message];
  const wakeArgs = ['--bg', '--resume', session.sessionId, ...messageArgs];
  const output = await runOutsideProgram(harness.claude, wakeArgs, folder);
  const printedId = readPrintedId(output);

  if (printedId !== undefined && printedId !== session.id) {
    await runOutsideProgram(harness.claude, ['stop', printedId]);
  }
}

export async function restartSession(harness: Harness, session: ClaudeSession): Promise<void> {
  await runOutsideProgram(harness.claude, ['respawn', session.id]);
}

export async function stopSession(harness: Harness, session: ClaudeSession): Promise<void> {
  await runOutsideProgram(harness.claude, ['stop', session.id]);
}

export async function isConnectedToPhone(harness: Harness, pid: number): Promise<boolean> {
  return (await findChatAddress(harness, pid)) !== undefined;
}

export async function findChatAddress(
  harness: Pick<Harness, 'sessionRecordsFolder'>,
  pid: number
): Promise<string | undefined> {
  const recordPath = join(harness.sessionRecordsFolder, `${pid}.json`);

  try {
    const text = await readFile(recordPath, 'utf8');
    const record = JSON.parse(text) as { bridgeSessionId?: unknown };
    const { bridgeSessionId } = record;
    const isChat = typeof bridgeSessionId === 'string' && bridgeSessionId !== '';
    return isChat ? `${CHATS_ADDRESS}/${bridgeSessionId}` : undefined;
  } catch {
    return undefined;
  }
}

function readPrintedId(output: string): string | undefined {
  return PRINTED_ID.exec(output)?.[1];
}

function parseSessions(output: string): ListedSession[] {
  const parsed = parseJson(output);

  if (!Array.isArray(parsed)) {
    throw new HarnessError(`${UNREADABLE_LIST}: the output is not a list`);
  }

  return parsed as ListedSession[];
}

function parseJson(text: string): unknown {
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed;
  } catch {
    throw new HarnessError(`${UNREADABLE_LIST}: the output is not JSON`);
  }
}

function toClaudeSession(listed: ListedSession): ClaudeSession {
  const isWorking = listed.state === 'working' && listed.status !== 'idle';
  return {
    id: String(listed.id),
    sessionId: String(listed.sessionId),
    name: String(listed.name),
    folder: String(listed.cwd),
    pid: typeof listed.pid === 'number' ? listed.pid : undefined,
    isWorking,
    isDone: isWorking ? false : DONE_STATES.get(listed.state),
    hasBackgroundWork: !isWorking && listed.status === 'busy',
    startedAt: Number(listed.startedAt),
  };
}
