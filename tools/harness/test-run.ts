import { spawn, type StdioOptions } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { availableParallelism } from 'node:os';

import { runOnComputer, showOnComputer } from './computer-shell';
import { HARNESS_LABEL, TEST_RUN_LABEL } from './container-part.domain';
import { writeForcedRemoval } from './containers';
import type { Harness } from './harness.domain';
import { describeHarnessError, HarnessError } from './harness.error';
import { withHeavyTurn } from './heavy-turns';
import { findOwnPlace } from './place-store';
import {
  INSTALL_PACKAGES,
  listPartsOptions,
  readSharedParts,
  writePartsScript,
} from './shared-parts';
import { quoteForShell, quoteWords } from './shell-text.domain';
import { writeFilePacking } from './source-files';
import { COMPUTER_NAMES, type Computer } from './stream-place.domain';
import { planTestCommands, type TestCommand } from './test-command.domain';
import { markComputerUsed } from './used-computers';

const RESULTS_FOLDER = 'test-results';
const FAILED_EXIT_CODE = 1;
const CUT_OFF_SIGNALS: NodeJS.Signals[] = ['SIGINT', 'SIGTERM', 'SIGHUP'];
const RUN_TESTS = [
  'set -e',
  `mkdir -p ${RESULTS_FOLDER}`,
  INSTALL_PACKAGES,
  'export VITEST_MAX_WORKERS=$((($(nproc) + 1) / 2))',
  'exec npm "$@"',
].join('\n');
const DOCKER_OPTIONS = [
  '--init',
  '--shm-size',
  '1g',
  '--volume',
  '/var/run/docker.sock:/var/run/docker.sock',
  '--env',
  'TESTCONTAINERS_HOST_OVERRIDE=host.docker.internal',
  '--env',
  'TESTS_RUN_IN_DOCKER=true',
];

export async function runStreamTests(
  harness: Harness,
  { folder, testArgs }: { folder: string; testArgs: string[] }
): Promise<number> {
  const computer = findOwnPlace(harness)?.computer ?? 'macBookPro';
  const commands = planTestCommands(computer, folder, testArgs);
  const exitCodes: number[] = [];

  for (const command of commands) {
    const run = command.computer === 'macBookPro' ? runHere : runInContainer;
    const exitCode = await withHeavyTurn(harness, command.computer, () =>
      run(harness, command, folder)
    );
    exitCodes.push(exitCode);
  }

  return exitCodes.find(exitCode => exitCode !== 0) ?? 0;
}

async function runHere(
  harness: Harness,
  { npmArgs }: TestCommand,
  folder: string
): Promise<number> {
  const options = {
    cwd: folder,
    env: { ...process.env, VITEST_MAX_WORKERS: String(Math.ceil(availableParallelism() / 2)) },
    stdio: ['ignore', 'inherit', 'inherit'] satisfies StdioOptions,
  };
  const program = spawn(harness.npm.path, npmArgs, options);
  const [exitCode] = (await once(program, 'close')) as [number | null];
  return exitCode ?? FAILED_EXIT_CODE;
}

async function runInContainer(
  harness: Harness,
  { computer, npmArgs, hasTestResults }: TestCommand,
  folder: string
): Promise<number> {
  markComputerUsed(harness, computer);
  const container = `run-my-day-harness-test-${randomUUID()}`;
  const stopWhenCutOff = removeAndExit.bind(undefined, harness, computer, container);
  CUT_OFF_SIGNALS.forEach(signal => process.once(signal, stopWhenCutOff));

  try {
    await createContainer(harness, { computer, container, folder, npmArgs });
    await showOnComputer(harness, computer, `docker start --attach ${container}`);
    const exitCode = await readExitCode(harness, computer, container);

    if (hasTestResults) {
      await bringBackResults(harness, { computer, container, folder });
    }

    await removeContainer(harness, computer, container);
    return exitCode;
  } catch (error) {
    const reason = describeHarnessError(error);
    throw new HarnessError(
      `The tests did not finish on the ${COMPUTER_NAMES[computer]}. This is not a failed test. ${reason}`
    );
  } finally {
    CUT_OFF_SIGNALS.forEach(signal => process.removeListener(signal, stopWhenCutOff));
  }
}

async function createContainer(
  harness: Harness,
  { computer, container, folder, npmArgs }: ContainerRun & { npmArgs: string[] }
): Promise<void> {
  const parts = readSharedParts(harness, folder);
  const labels = [
    '--label',
    `${HARNESS_LABEL}=${harness.repositoryFolder}`,
    '--label',
    `${TEST_RUN_LABEL}=${process.pid}`,
  ];
  const options = [...DOCKER_OPTIONS, ...labels, ...listPartsOptions(parts), '--name', container];
  const command = ['bash', '-c', RUN_TESTS, 'npm', ...npmArgs];
  const script = [
    writePartsScript(harness, parts),
    `docker create ${quoteWords([...options, parts.image, ...command])} >/dev/null`,
    `docker cp - ${container}:/app`,
  ].join('\n');
  await runOnComputer(harness, computer, { input: writeFilePacking(folder), script });
}

interface ContainerRun {
  computer: Computer;
  container: string;
  folder: string;
}

async function readExitCode(
  harness: Harness,
  computer: Computer,
  container: string
): Promise<number> {
  const script = `docker inspect --format '{{.State.Status}} {{.State.ExitCode}}' ${container}`;
  const output = await runOnComputer(harness, computer, { script });
  const [status, exitCode] = output.trim().split(' ');

  if (status !== 'exited') {
    throw new HarnessError('The connection to the running tests was lost');
  }

  return Number(exitCode);
}

async function bringBackResults(
  harness: Harness,
  { computer, container, folder }: ContainerRun
): Promise<void> {
  const here = quoteForShell(folder);
  await runOnComputer(harness, computer, {
    script: `docker cp ${container}:/app/${RESULTS_FOLDER} -`,
    output: `(rm -rf ${here}/${RESULTS_FOLDER} && tar -xf - -C ${here})`,
  });
}

async function removeContainer(
  harness: Harness,
  computer: Computer,
  container: string
): Promise<void> {
  const script = writeForcedRemoval([container]);
  await runOnComputer(harness, computer, { script, isQuick: true });
}

function removeAndExit(harness: Harness, computer: Computer, container: string): void {
  void removeContainer(harness, computer, container).finally(() => process.exit(FAILED_EXIT_CODE));
}
