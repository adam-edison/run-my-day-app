import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { caseKey, readHandTest, writeJson, type Places } from './hand-tests.mts';
import type { Routine, Tools } from './routine.mts';

interface FakeTools extends Tools {
  calls: string[];
  lines: string[];
}

export interface FakeOptions {
  answers?: Record<string, string | Error>;
  copyStarts?: boolean;
}

const DEFAULT_ANSWERS: Record<string, string> = {
  'gh pr list --state open': '[]',
  'gh pr list --state merged': '[]',
  'git rev-parse origin/main': 'main-commit',
};

export function makePlaces(): Places {
  const root = mkdtempSync(join(tmpdir(), 'routine-'));
  const places: Places = {
    stepsFolder: `${root}/steps`,
    handTestsFolder: `${root}/hand-tests`,
    resultsFolder: `${root}/results`,
    passesFolder: `${root}/results/passes`,
    copiesFile: `${root}/copies.json`,
    copyFilesFolder: `${root}/copies`,
    copyLogsFolder: `${root}/logs`,
    mergeQueueFile: `${root}/merge-queue.json`,
    leftoversFile: `${root}/leftovers.json`,
    devEnvironmentFile: `${root}/dev-environment.json`,
    devLogFile: `${root}/dev-environment.log`,
    mainCheckout: `${root}/main`,
  };
  for (const folder of ['steps', 'hand-tests', 'results/passes', 'copies', 'logs', 'main']) {
    mkdirSync(`${root}/${folder}`, { recursive: true });
  }
  return places;
}

export function makeRoutine(places: Places, options: FakeOptions = {}): Routine {
  return { places, tools: fakeTools(options), reported: new Set() };
}

export function callsOf(routine: Routine): string[] {
  return (routine.tools as FakeTools).calls;
}

export function linesOf(routine: Routine): string[] {
  return (routine.tools as FakeTools).lines;
}

export function writeHandTest(places: Places, ticket: string, caseTitles: string[]): void {
  const cases = caseTitles.map(
    (title, index) =>
      `## ${index + 1}. ${title}\n\nSteps:\n1. Press "${title}".\n\nExpected:\n- ${title} works.\n`
  );
  const head = `# Hand test for #${ticket}: Ticket ${ticket}\n\nPreconditions: Open http://localhost:3200.\n`;
  writeFileSync(`${places.stepsFolder}/test-steps-${ticket}.md`, [head, ...cases].join('\n'));
}

export function passAllCases(places: Places, ticket: string, report: string): void {
  const cases = readHandTest(places, ticket).cases;
  const passes = Object.fromEntries(cases.map(testCase => [caseKey(testCase), '2026-12-17']));
  writeJson(`${places.passesFolder}/${ticket}.json`, passes);
  writeFileSync(`${places.resultsFolder}/${ticket}-2026-12-17T10-00-00-000Z.md`, report);
}

export function pullRequestList(
  pullRequests: { number: number; branch: string; isDraft?: boolean }[]
) {
  return JSON.stringify(
    pullRequests.map(({ number, branch, isDraft }) => ({
      number,
      title: `Pull request ${number}`,
      url: `https://github.com/example/pull/${number}`,
      headRefName: branch,
      headRefOid: `${number}-head`,
      isDraft: isDraft ?? false,
    }))
  );
}

const COPY_COMMAND = 'node tsx /main/.agents/skills/hand-test-checklist/start-copy.mts /w/384 4100';

export function writeMergedCopy(places: Places): void {
  writeJson(`${places.copyFilesFolder}/4100.json`, { pid: 4242, worktree: '/w/384', port: 4100 });
  writeJson(places.copiesFile, { '384': 'http://localhost:4100', '519': 'http://localhost:3600' });
  writeJson(places.mergeQueueFile, [
    { number: 529, reason: '#384 passed all 6 hand test cases.' },
    { number: 550, reason: '#519 passed all 2 hand test cases.' },
  ]);
}

export function mergedAnswers(
  extra: Record<string, string | Error> = {}
): Record<string, string | Error> {
  return {
    'gh pr list --state open': pullRequestList([{ number: 550, branch: '519-done-count' }]),
    'gh pr list --state merged': pullRequestList([{ number: 529, branch: '384-repeat-a-task' }]),
    'git worktree list': worktreeList([{ path: '/w/384', branch: '384-repeat-a-task' }]),
    'ps -p 4242': COPY_COMMAND,
    ...extra,
  };
}

export function readyAnswers(isDraft: boolean): Record<string, string> {
  return {
    'gh pr list --state open': pullRequestList([{ number: 601, branch: '600-archive', isDraft }]),
    'git worktree list': worktreeList([{ path: '/w/600', branch: '600-archive' }]),
  };
}

export function writeReadyTicket(places: Places): void {
  writeFileSync(`${places.handTestsFolder}/test-steps-600.md`, '# Hand test for #600: Archive\n');
  writeJson(places.copiesFile, { '384': 'http://localhost:3200' });
  writeJson(`${places.copyFilesFolder}/3300.json`, { pid: 1, worktree: '/w/519', port: 3300 });
}

function worktreeList(worktrees: { path: string; branch: string }[]): string {
  return worktrees
    .map(({ path, branch }) => `worktree ${path}\nHEAD abc\nbranch refs/heads/${branch}`)
    .join('\n\n');
}

function fakeTools(options: FakeOptions): FakeTools {
  const answers = { ...DEFAULT_ANSWERS, ...options.answers };
  const calls: string[] = [];
  const lines: string[] = [];
  return {
    calls,
    lines,
    run: async (command, commandArguments, folder) => {
      const call = `${command} ${commandArguments.join(' ')}`;
      calls.push(`${call} in ${folder}`);
      const matches = Object.keys(answers).filter(prefix => call.startsWith(prefix));
      const key = matches.sort((first, second) => second.length - first.length)[0];
      const answer = key === undefined ? '' : answers[key];
      if (answer instanceof Error) throw answer;
      return answer ?? '';
    },
    stopCopy: async pid => {
      calls.push(`stop copy ${pid}`);
    },
    startCopy: async ({ worktree, port, logFile }) => {
      calls.push(`start copy ${worktree} ${port} ${logFile}`);
      return options.copyStarts ?? true;
    },
    restartDevServer: async () => {
      calls.push('restart dev server');
      return '';
    },
    log: line => lines.push(line),
  };
}
