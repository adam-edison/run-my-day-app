import { randomBytes } from 'node:crypto';
import { appendFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FIRST_UNUSED_PID = 4_000_000;
const PID_RANGE = 100_000;

interface FakeSession {
  id: string;
  sessionId: string;
  pid?: number;
  kind: string;
  state: string;
  startedAt: number;
  name: string;
  cwd: string;
  model?: string;
  effort?: string;
}

const [, , stateFolder = '', ...claudeArgs] = process.argv;
const sessionsFolder = join(stateFolder, 'sessions');
const recordsFolder = join(stateFolder, 'records');
const [command, target = ''] = claudeArgs;

appendFileSync(join(stateFolder, 'calls.jsonl'), `${JSON.stringify(claudeArgs)}\n`);

if (command === 'agents') {
  process.stdout.write(JSON.stringify(readdirSync(sessionsFolder).map(readSession)));
} else if (command === 'respawn') {
  failWhenAsked('respawn');
  runSession(readSession(`${target}.json`), 'done');
} else if (command === 'stop') {
  failWhenAsked('stop');
  saveSession({ ...readSession(`${target}.json`), pid: undefined, state: 'stopped' });
} else {
  startSession();
}

function startSession(): void {
  failWhenUntrusted();
  const identity = chooseIdentity();
  runSession({ ...identity, kind: 'background', state: 'working', startedAt: 0 }, 'working');
  const isLate = readdirSync(join(stateFolder, 'failing')).includes('late-launch');

  if (isLate) {
    process.stderr.write('Background service did not respond\n');
    process.exit(1);
  }

  process.stdout.write(`backgrounded · ${identity.id} · ${identity.name}\n`);
}

function chooseIdentity(): Omit<FakeSession, 'pid' | 'kind' | 'state' | 'startedAt'> {
  const resumedId = readOption('--resume');
  const listed = readdirSync(sessionsFolder).map(readSession);
  const resumed = listed.find(session => session.sessionId === resumedId);
  const options = chooseOptions(resumed);

  if (resumedId === undefined || isResumedAsCopy(resumed)) {
    const id = randomBytes(4).toString('hex');
    return { id, sessionId: `${id}-0000-4000-8000-000000000000`, ...options };
  }

  return { id: resumedId.slice(0, 8), sessionId: resumedId, ...options };
}

function chooseOptions(
  resumed: FakeSession | undefined
): Pick<FakeSession, 'name' | 'cwd' | 'model' | 'effort'> {
  return {
    name: readOption('--name') ?? resumed?.name ?? 'unnamed',
    cwd: process.cwd(),
    model: readOption('--model') ?? resumed?.model,
    effort: readOption('--effort') ?? resumed?.effort,
  };
}

function isResumedAsCopy(resumed: FakeSession | undefined): boolean {
  return resumed !== undefined && (resumed.pid !== undefined || hasNewOptions());
}

function failWhenUntrusted(): void {
  const isUntrusted = readUntrustedFolders().some(folder => process.cwd().endsWith(folder));

  if (isUntrusted) {
    const instruction = `Run \`claude\` in ${process.cwd()} once and accept the trust prompt`;
    process.stderr.write(`Workspace not trusted. ${instruction}, then retry.\n`);
    process.exit(1);
  }
}

function runSession(session: FakeSession, state: string): void {
  const pid = FIRST_UNUSED_PID + (randomBytes(4).readUInt32BE() % PID_RANGE);
  saveSession({ ...session, pid, state, startedAt: Date.now() });
  const record = JSON.stringify({ pid, bridgeSessionId: `session_${session.id}` });
  writeFileSync(join(recordsFolder, `${pid}.json`), record);
}

function readSession(fileName: string): FakeSession {
  return JSON.parse(readFileSync(join(sessionsFolder, fileName), 'utf8')) as FakeSession;
}

function saveSession(session: FakeSession): void {
  writeFileSync(join(sessionsFolder, `${session.id}.json`), JSON.stringify(session));
}

function readOption(name: string): string | undefined {
  const index = claudeArgs.indexOf(name);
  return index === -1 ? undefined : claudeArgs[index + 1];
}

function hasNewOptions(): boolean {
  const options = claudeArgs.filter(argument => argument.startsWith('--'));
  return options.some(option => option !== '--bg' && option !== '--resume');
}

function readUntrustedFolders(): string[] {
  return readdirSync(join(stateFolder, 'untrusted'));
}

function failWhenAsked(failingCommand: string): void {
  const failingTargets = readdirSync(join(stateFolder, 'failing'));

  if (failingTargets.includes(`${failingCommand}-${target}`)) {
    process.stderr.write('Background service did not respond\n');
    process.exit(1);
  }
}
