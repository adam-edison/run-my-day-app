import { describe, expect, it } from 'vitest';

import { runTestBanHook } from '../_fixtures/agent-rules/test-ban-hook';

describe('the hook that keeps agents from starting tests', () => {
  it('blocks a test runner, and names the script to run instead', async () => {
    const { status, stderr } = await runTestBanHook('npx vitest run');

    expect(status).toBe(2);
    expect(stderr).toContain(
      'node_modules/.bin/tsx tools/harness/run-harness-test.script.ts\n\n' +
        'It runs the test files that this branch added or changed, and the ones that failed.'
    );
  });

  it('lets every other command through', async () => {
    const { status, stderr } = await runTestBanHook('git status');

    expect(status).toBe(0);
    expect(stderr).toBe('');
  });
});
