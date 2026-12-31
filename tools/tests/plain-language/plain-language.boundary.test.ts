import { describe, expect, it } from 'vitest';

import {
  checkCommitMessage,
  endTurn,
  startAgentSession,
} from '../_fixtures/plain-language/plain-language-scripts';

const PROBLEM = {
  quote: 'The run of a routine opens to its tasks.',
  kind: 'needs a second reading' as const,
  rewrite: 'When you open a routine, you see its tasks.',
};

describe('the plain language check of what an agent writes', () => {
  it('sends an unclear message back with a clearer sentence', async () => {
    const session = await startAgentSession([PROBLEM]);

    const { stdout } = await endTurn(session, 'The run of a routine opens to its tasks.');

    const answer = JSON.parse(stdout) as { decision: string; reason: string };
    expect(answer.decision).toBe('block');
    expect(answer.reason).toContain(
      '- "The run of a routine opens to its tasks."\n' +
        '  Clearer: "When you open a routine, you see its tasks."'
    );
  });

  it('lets a clear message through', async () => {
    const session = await startAgentSession([]);

    const { stdout, status } = await endTurn(
      session,
      'When you open a routine, you see its tasks.'
    );

    expect(stdout).toBe('');
    expect(status).toBe(0);
  });

  it('lets the fourth try through, so that an agent never rewrites forever', async () => {
    const session = await startAgentSession([PROBLEM]);

    const first = await endTurn(session, 'One');
    const second = await endTurn(session, 'Two');
    const third = await endTurn(session, 'Three');
    const fourth = await endTurn(session, 'Four');
    const nextMessage = await endTurn(session, 'Five');

    const tries = [first, second, third, fourth, nextMessage];
    expect(tries.map(({ stdout }) => stdout !== '')).toEqual([true, true, true, false, true]);
  });

  it('lets a message through when the check cannot run, and says so', async () => {
    const session = await startAgentSession('no answer');

    const { stdout, stderr } = await endTurn(session, 'Anything');

    expect(stdout).toBe('');
    expect(stderr).toBe('The plain language check did not run: claude ended with 1\n');
  });

  it('refuses an unclear commit message', async () => {
    const session = await startAgentSession([PROBLEM]);

    const { status, stderr } = await checkCommitMessage(session, 'fix: open the run\n\nUnclear.');

    expect(status).toBe(1);
    expect(stderr).toContain('This commit message is not in plain language.');
  });

  it('leaves a merge message of git and a commit of the developer alone', async () => {
    const session = await startAgentSession([PROBLEM]);
    const developer = { ...session, env: { ...session.env, CLAUDECODE: '' } };

    const merge = await checkCommitMessage(session, "Merge branch 'main' into 38-scan-folders\n");
    const byDeveloper = await checkCommitMessage(developer, 'fix: open the run');

    expect([merge.status, byDeveloper.status]).toEqual([0, 0]);
  });
});
