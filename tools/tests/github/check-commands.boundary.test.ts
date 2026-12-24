import { describe, expect, it } from 'vitest';

import { runCommand } from '../../github/commands/run-command';
import { InTurn, makePull } from '../_fixtures/github/answers';
import { connectWithAnswers, listChanges } from '../_fixtures/github/connected-github';

const CHECK_RUNS_PATH = 'commits/heads/38-scan-folders/check-runs';

describe('the commands for checks and project information', () => {
  it('shows the check runs and the statuses of a pull request', async () => {
    const { github } = await connectWithAnswers({
      [CHECK_RUNS_PATH]: {
        total_count: 3,
        check_runs: [
          { name: 'Check', conclusion: 'success', html_url: 'check-url' },
          { name: 'Boundary', conclusion: 'failure', html_url: 'boundary-url' },
          { name: 'Browser', conclusion: null, html_url: 'browser-url' },
        ],
      },
      'commits/heads/38-scan-folders/status': {
        statuses: [{ context: 'Review', state: 'success', target_url: 'review-url' }],
      },
    });

    const output = await runCommand(github, ['checks', 'list', '801']);

    expect(output).toBe(
      [
        'Checks: 2 passed, 1 failed, 1 still running',
        'passed | Check | check-url',
        'failed | Boundary | boundary-url',
        'running | Browser | browser-url',
        'passed | Review | review-url',
      ].join('\n')
    );
  });

  it.each([
    { situation: 'is merged', changes: { state: 'closed', merged_at: '2026-12-24T10:00:00Z' } },
    {
      situation: 'comes from a fork',
      changes: {
        head: { ref: 'main', sha: 'abc123', repo: { id: 2 } },
        base: { ref: 'main', repo: { id: 1 } },
      },
    },
  ])('shows the checks of the last commit when the pull request $situation', async pull => {
    const { github } = await connectWithAnswers({
      'pulls/801': makePull(801, pull.changes),
      'commits/abc123/check-runs': {
        total_count: 1,
        check_runs: [{ name: 'Check', conclusion: 'success', html_url: 'check-url' }],
      },
    });

    const output = await runCommand(github, ['checks', 'list', '801']);

    expect(output).toContain('passed | Check | check-url');
  });

  it('waits until the checks have started and finished', async () => {
    const none = { total_count: 0, check_runs: [] };
    const running = {
      total_count: 1,
      check_runs: [{ name: 'Check', conclusion: null, html_url: 'check-url' }],
    };
    const passed = {
      total_count: 1,
      check_runs: [{ name: 'Check', conclusion: 'success', html_url: 'check-url' }],
    };
    const answers = { [CHECK_RUNS_PATH]: new InTurn(none, running, passed) };
    const { github } = await connectWithAnswers(answers);

    const output = await runCommand(github, ['checks', 'wait', '801']);

    expect(output).toBe('Checks: 1 passed, 0 failed, 0 still running\npassed | Check | check-url');
  });

  it('shows the log of only the failed step, without times and colors', async () => {
    const steps = [
      { number: 1, name: 'Install', conclusion: 'success' },
      { number: 2, name: 'Run every check', conclusion: 'failure' },
    ];
    const { github } = await connectWithAnswers({
      'actions/runs/90/jobs': { total_count: 1, jobs: [{ id: 5, name: 'Check', steps }] },
      'actions/jobs/5/steps/2/logs':
        '2026-12-19T03:35:50.4995434Z \u001B[31mOne test failed\u001B[39m\n' +
        '2026-12-19T03:35:50.5254831Z ##[error]Process completed with exit code 1.\n',
    });

    const output = await runCommand(github, ['runs', 'log', '90']);

    expect(output).toBe(
      'Failed: Check | Run every check\n' +
        'One test failed\n' +
        '##[error]Process completed with exit code 1.'
    );
  });

  it('shows the log of a step that GitHub cancelled', async () => {
    const steps = [{ number: 3, name: 'Run the tests', conclusion: 'cancelled' }];
    const { github } = await connectWithAnswers({
      'actions/runs/90/jobs': { total_count: 1, jobs: [{ id: 5, name: 'Check', steps }] },
      'actions/jobs/5/steps/3/logs': '2026-12-19T03:35:50.4995434Z The operation was canceled.\n',
    });

    const output = await runCommand(github, ['runs', 'log', '90']);

    expect(output).toBe('Cancelled: Check | Run the tests\nThe operation was canceled.');
  });

  it('lists the newest runs of one workflow', async () => {
    const run = {
      id: 90,
      name: 'Browser tests',
      head_branch: 'main',
      conclusion: null,
      status: 'in_progress',
      created_at: '2026-12-24T10:00:00Z',
      html_url: 'run-url',
    };
    const { github, fake } = await connectWithAnswers({
      'actions/workflows/browser.yaml/runs': { total_count: 1, workflow_runs: [run] },
    });
    const options = ['--workflow', 'browser.yaml', '--branch', 'main', '--limit', '3'];

    const output = await runCommand(github, ['runs', 'list', ...options]);

    expect(output).toBe('90 | in progress | Browser tests | main | 2026-12-24T10:00:00Z');
    expect(fake.requests[0]?.query).toEqual({ branch: 'main', per_page: '3' });
  });

  it.each([
    {
      commandArgs: ['runs', 'again', '90'],
      change: { path: 'actions/runs/90/rerun-failed-jobs', body: undefined },
      output: 'The failed jobs of run 90 run again',
    },
    {
      commandArgs: ['runs', 'start', 'slow.yaml', '--input', 'size=big'],
      change: {
        path: 'actions/workflows/slow.yaml/dispatches',
        body: { ref: 'main', inputs: { size: 'big' } },
      },
      output: 'Started slow.yaml on main',
    },
    {
      commandArgs: ['milestones', 'create', '--title', 'Beta 3'],
      change: { path: 'milestones', body: { title: 'Beta 3', description: '' } },
      output: 'Created the milestone "Beta 3": https://github.com/o/r/new-reply',
    },
    {
      commandArgs: ['labels', 'create', '--name', 'area: art', '--description', 'Pictures'],
      change: {
        path: 'labels',
        body: { name: 'area: art', description: 'Pictures', color: 'ededed' },
      },
      output: 'Created the label "area: art"',
    },
  ])('sends one change with $commandArgs', async ({ commandArgs, change, output }) => {
    const { github, fake } = await connectWithAnswers({});

    const printed = await runCommand(github, commandArgs);

    expect(printed).toBe(output);
    expect(listChanges(fake)).toEqual([{ method: 'POST', ...change }]);
  });

  it.each([
    { commandArgs: ['milestones', 'list'], output: '5. Alpha 1 | 3 open | After daily use' },
    { commandArgs: ['labels', 'list', '--prefix', 'area: '], output: 'area: music | Songs' },
    { commandArgs: ['branches', 'list'], output: 'main\n38-scan-folders' },
    { commandArgs: ['releases', 'list'], output: 'v1.0.0 | First | 2026-12-24T10:00:00Z' },
    {
      commandArgs: ['limits', 'show'],
      output: 'REST | 4000 of 5000 left | new limit at 2026-12-24T10:00:00.000Z',
    },
  ])('lists project information with $commandArgs', async ({ commandArgs, output }) => {
    const core = { limit: 5000, remaining: 4000, reset: Date.parse('2026-12-24T10:00:00Z') / 1000 };
    const { github } = await connectWithAnswers({
      milestones: [
        { number: 6, title: '5. Alpha 1', open_issues: 3, description: 'After daily use' },
      ],
      labels: [
        { name: 'area: music', description: 'Songs' },
        { name: 'bug', description: null },
      ],
      branches: [{ name: 'main' }, { name: '38-scan-folders' }],
      releases: [{ tag_name: 'v1.0.0', name: 'First', published_at: '2026-12-24T10:00:00Z' }],
      rate_limit: { resources: { core } },
    });

    const printed = await runCommand(github, commandArgs);

    expect(printed).toBe(output);
  });

  describe('when no command is given', () => {
    it('lists every command, and none of them merges or deletes', async () => {
      const { github, fake } = await connectWithAnswers({});

      const help = await runCommand(github, []);

      expect(help).toContain('tickets list');
      expect(help).toContain('pulls can-merge');
      expect(help).not.toMatch(/^\S+ (merge|delete)\b/m);
      expect(fake.requests).toEqual([]);
    });
  });
});
