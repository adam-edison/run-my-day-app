import { describe, expect, it } from 'vitest';

import {
  checkCommitMessage,
  checkDraft,
  startAgentSession,
} from '../_fixtures/plain-language/plain-language-scripts';

const PROBLEM = {
  quote: 'The run of a routine opens to its tasks.',
  kind: 'needs a second reading' as const,
  rewrite: 'When you open a routine, you see its tasks.',
};

describe('the plain language check of what an agent writes', () => {
  it('gives a clearer sentence for an unclear draft of a message', async () => {
    const session = await startAgentSession([PROBLEM]);

    const { stdout } = await checkDraft(session, 'The run of a routine opens to its tasks.');

    expect(stdout).toContain(
      '- "The run of a routine opens to its tasks."\n' +
        '  Clearer: "When you open a routine, you see its tasks."'
    );
    expect(stdout).toContain('Correct the draft, and check it again before you send it.');
  });

  it('tells the agent to send a clear draft', async () => {
    const session = await startAgentSession([]);

    const { stdout } = await checkDraft(session, 'When you open a routine, you see its tasks.');

    expect(stdout).toBe('Send exactly this text now.\n');
  });

  it('accepts the fourth draft, so that an agent never rewrites forever', async () => {
    const session = await startAgentSession([PROBLEM]);

    const first = await checkDraft(session, 'One');
    const second = await checkDraft(session, 'Two');
    const third = await checkDraft(session, 'Three');
    const fourth = await checkDraft(session, 'Four');
    const nextMessage = await checkDraft(session, 'Five');

    const drafts = [first, second, third, fourth, nextMessage];
    const isAccepted = drafts.map(({ stdout }) => stdout === 'Send exactly this text now.\n');
    expect(isAccepted).toEqual([false, false, false, true, false]);
  });

  it('accepts a draft when the check cannot run, and says so', async () => {
    const session = await startAgentSession('no answer');

    const { stdout, stderr } = await checkDraft(session, 'Anything');

    expect(stdout).toBe('Send exactly this text now.\n');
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
