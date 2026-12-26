import { stripVTControlCharacters } from 'node:util';

import { FULL_PAGE, type GitHub } from './github-client';
import { explainMissing, GitHubError } from './github.error';
import { readDefaultBranch } from './repository';

const LINE_TIME = /^\uFEFF?\d{4}-\d{2}-\d{2}T[\d:.]+Z /;
const STOPPED_RESULTS = ['failure', 'cancelled'];
const STEP_LOG = 'GET /repos/{owner}/{repo}/actions/jobs/{job_id}/steps/{step_number}/logs';

interface RunSource {
  repository?: { id: number | bigint };
  head_repository?: { id: number | bigint } | null;
}

export interface WorkflowRun {
  id: number;
  name: string;
  branch: string;
  isFromFork: boolean;
  result: string;
  startedAt: string;
  url: string;
}

export interface FinishedRun {
  id: number;
  attempt: number;
  url: string;
}

export interface JobAnnotation {
  level: string;
  title: string;
  message: string;
}

export interface FailedStep {
  job: string;
  step: string;
  result: 'failed' | 'cancelled';
  lines: string[];
}

export async function listWorkflowRuns(
  { octokit, settings }: GitHub,
  {
    branch,
    workflow,
    limit,
  }: { branch: string | undefined; workflow: string | undefined; limit: number }
): Promise<WorkflowRun[]> {
  const options = {
    ...settings.repository,
    per_page: limit,
    ...(branch === undefined ? {} : { branch }),
  };
  const { data } =
    workflow === undefined
      ? await octokit.rest.actions.listWorkflowRunsForRepo(options)
      : await explainMissing(
          `workflow ${workflow}`,
          octokit.rest.actions.listWorkflowRuns({ ...options, workflow_id: workflow })
        );
  return data.workflow_runs.map(run => ({
    id: run.id,
    name: run.name ?? '',
    branch: run.head_branch ?? '',
    isFromFork: isFromFork(run),
    result: (run.conclusion ?? run.status ?? '').replaceAll('_', ' '),
    startedAt: run.created_at,
    url: run.html_url,
  }));
}

export async function listFinishedScheduledRuns(
  { octokit, settings }: GitHub,
  workflow: string
): Promise<FinishedRun[]> {
  const { data } = await explainMissing(
    `workflow ${workflow}`,
    octokit.rest.actions.listWorkflowRuns({
      ...settings.repository,
      ...FULL_PAGE,
      workflow_id: workflow,
      event: 'schedule',
      status: 'completed',
    })
  );
  return data.workflow_runs.map(run => ({
    id: run.id,
    attempt: run.run_attempt ?? 1,
    url: run.html_url,
  }));
}

export async function listJobAnnotations(
  github: GitHub,
  runId: number,
  jobName: string
): Promise<JobAnnotation[]> {
  const { octokit, settings } = github;
  const jobs = await listJobs(github, runId);
  const job = jobs.find(({ name }) => name === jobName);

  if (job === undefined) {
    return [];
  }

  const annotations = await octokit.paginate(octokit.rest.checks.listAnnotations, {
    ...settings.repository,
    ...FULL_PAGE,
    check_run_id: job.id,
  });
  return annotations.map(({ annotation_level: level, title, message }) => ({
    level: level ?? '',
    title: title ?? '',
    message: message ?? '',
  }));
}

export async function isForkRun({ octokit, settings }: GitHub, runId: number): Promise<boolean> {
  const { data } = await explainMissing(
    `workflow run ${runId}`,
    octokit.rest.actions.getWorkflowRun({ ...settings.repository, run_id: runId })
  );
  return isFromFork(data);
}

export async function readFailedSteps(github: GitHub, runId: number): Promise<FailedStep[]> {
  const { octokit, settings } = github;
  const jobs = await listJobs(github, runId);
  const failedSteps: FailedStep[] = [];

  for (const job of jobs) {
    const steps = job.steps?.filter(step => STOPPED_RESULTS.includes(step.conclusion ?? '')) ?? [];

    for (const step of steps) {
      const { data } = await octokit.request(STEP_LOG, {
        ...settings.repository,
        job_id: job.id,
        step_number: step.number,
      });
      const result = step.conclusion === 'cancelled' ? 'cancelled' : 'failed';
      failedSteps.push({ job: job.name, step: step.name, result, lines: tidyLog(String(data)) });
    }
  }

  return failedSteps;
}

export async function runFailedJobsAgain(
  { octokit, settings }: GitHub,
  runId: number
): Promise<void> {
  const run = { ...settings.repository, run_id: runId };
  const request = octokit.rest.actions.reRunWorkflowFailedJobs(run);
  await explainMissing(`workflow run ${runId}`, request);
}

export async function startWorkflow(
  github: GitHub,
  workflow: string,
  { branch, inputs }: { branch: string | undefined; inputs: string[] }
): Promise<string> {
  const { octokit, settings } = github;
  const ref = branch ?? (await readDefaultBranch(github));
  const start = octokit.rest.actions.createWorkflowDispatch({
    ...settings.repository,
    workflow_id: workflow,
    ref,
    inputs: Object.fromEntries(inputs.map(readInput)),
  });
  await explainMissing(`workflow ${workflow}, or no branch ${ref}`, start);
  return ref;
}

async function listJobs({ octokit, settings }: GitHub, runId: number) {
  return explainMissing(
    `workflow run ${runId}`,
    octokit.paginate(octokit.rest.actions.listJobsForWorkflowRun, {
      ...settings.repository,
      ...FULL_PAGE,
      run_id: runId,
    })
  );
}

function isFromFork({ repository, head_repository: source }: RunSource): boolean {
  return source?.id !== repository?.id;
}

function tidyLog(log: string): string[] {
  const lines = stripVTControlCharacters(log).trimEnd().split('\n');
  return lines.map(line => line.replace(LINE_TIME, '').trimEnd());
}

function readInput(input: string): [string, string] {
  const [, name, value] = /^([^=]+)=(.*)$/s.exec(input) ?? [];

  if (name === undefined || value === undefined) {
    throw new GitHubError(`Write the input "${input}" as name=value`);
  }

  return [name, value];
}
