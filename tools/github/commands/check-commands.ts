import { listChecks, waitForChecks, type Check } from '../checks';
import type { GitHub } from '../github-client';
import {
  isForkRun,
  listWorkflowRuns,
  readFailedSteps,
  runFailedJobsAgain,
  startWorkflow,
} from '../workflow-runs';
import {
  LIST_OPTION,
  printLine,
  readList,
  readNumber,
  readNumberOption,
  readOption,
  readWord,
  TEXT_OPTION,
  type Command,
  type CommandInput,
  type CommandResult,
} from './command';
import { joinParts } from './descriptions';
import { describeLeftOut } from './own-text';

const PULL_NUMBER = 'the number of the pull request';
const RUN_ID = 'the id of the workflow run';
const FORK_RUNS = 'Left out, because it comes from a fork';
const FORK_LOG = 'This run comes from a fork, so its log is left out. Read it on GitHub.';
const DEFAULT_WAIT_MINUTES = 9;
const DEFAULT_RUN_COUNT = 10;
const MILLISECONDS_PER_MINUTE = 60_000;

export const checkCommands: Command[] = [
  {
    name: 'checks list',
    usage: '<pull request>',
    summary: 'Show the checks of a pull request',
    run: showChecks,
  },
  {
    name: 'checks wait',
    usage: '<pull request> [--minutes <number>]',
    summary: 'Wait until every check of a pull request finishes, for 9 minutes unless you say more',
    options: { minutes: TEXT_OPTION },
    run: waitAndShowChecks,
  },
  {
    name: 'runs list',
    usage: '[--branch <branch>] [--workflow <file>] [--limit <number>]',
    summary: 'List the newest workflow runs',
    options: { branch: TEXT_OPTION, workflow: TEXT_OPTION, limit: TEXT_OPTION },
    run: showRuns,
  },
  {
    name: 'runs log',
    usage: '<run id>',
    summary: 'Show the log of only the failed and cancelled steps of a workflow run',
    run: showFailedLog,
  },
  {
    name: 'runs again',
    usage: '<run id>',
    summary: 'Run the failed jobs of a workflow run again',
    run: runAgain,
  },
  {
    name: 'runs start',
    usage: '<workflow file> [--branch <branch>] [--input <name=value>...]',
    summary: 'Start a workflow',
    options: { branch: TEXT_OPTION, input: LIST_OPTION },
    run: startOneWorkflow,
  },
];

async function showChecks(github: GitHub, input: CommandInput): Promise<CommandResult> {
  return describeChecks(await listChecks(github, readNumber(input, 0, PULL_NUMBER)));
}

async function waitAndShowChecks(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const number = readNumber(input, 0, PULL_NUMBER);
  const minutes = readNumberOption(input, 'minutes') ?? DEFAULT_WAIT_MINUTES;
  return describeChecks(await waitForChecks(github, number, minutes * MILLISECONDS_PER_MINUTE));
}

async function showRuns(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const runs = await listWorkflowRuns(github, {
    branch: readOption(input, 'branch'),
    workflow: readOption(input, 'workflow'),
    limit: readNumberOption(input, 'limit') ?? DEFAULT_RUN_COUNT,
  });
  const own = runs.filter(run => !run.isFromFork);
  const lines = own.map(({ id, name, result, branch, startedAt }) =>
    joinParts([String(id), result, name, branch, startedAt])
  );
  return { lines: [...lines, ...describeLeftOut(FORK_RUNS, runs.length - own.length)], data: own };
}

async function showFailedLog(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const runId = readNumber(input, 0, RUN_ID);

  if (await isForkRun(github, runId)) {
    return printLine(FORK_LOG, []);
  }

  const steps = await readFailedSteps(github, runId);

  if (steps.length === 0) {
    return printLine('No step of this run failed or was cancelled', []);
  }

  const lines = steps.flatMap(({ job, step, result, lines: logLines }) => [
    `${result === 'failed' ? 'Failed' : 'Cancelled'}: ${job} | ${step}`,
    ...logLines,
    '',
  ]);
  return { lines, data: steps };
}

async function runAgain(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const runId = readNumber(input, 0, RUN_ID);
  await runFailedJobsAgain(github, runId);
  return printLine(`The failed jobs of run ${runId} run again`, { runId });
}

async function startOneWorkflow(github: GitHub, input: CommandInput): Promise<CommandResult> {
  const workflow = readWord(input, 0, 'the file name of the workflow');
  const options = { branch: readOption(input, 'branch'), inputs: readList(input, 'input') };
  const branch = await startWorkflow(github, workflow, options);
  return printLine(`Started ${workflow} on ${branch}`, { workflow, branch });
}

function describeChecks(checks: Check[]): CommandResult {
  const [failed, running] = (['failed', 'running'] as const).map(result =>
    checks.filter(check => check.result === result)
  );
  const passedCount = checks.length - (failed?.length ?? 0) - (running?.length ?? 0);
  const counts = `${passedCount} passed, ${failed?.length} failed, ${running?.length} still running`;
  const summary = checks.length === 0 ? 'There are no checks yet' : `Checks: ${counts}`;
  const lines = checks.map(({ result, name, url }) => joinParts([result, name, url]));
  return { lines: [summary, ...lines], data: checks };
}
