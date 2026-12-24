import { describe, expect, it } from 'vitest';

import { planTestRuns } from '../../harness/changed-tests.domain';

describe('the test runs for changed files', () => {
  it.each([
    { file: 'packages/core/tests/a.unit.test.ts', script: 'test:unit', isRunByHarness: false },
    { file: 'apps/server/tests/a.api.test.ts', script: 'test:api', isRunByHarness: false },
    { file: 'apps/server/tests/a.boundary.test.ts', script: 'test:boundary', isRunByHarness: true },
    { file: 'e2e/a.e2e.test.ts', script: 'test:e2e', isRunByHarness: true },
    {
      file: 'self-hosting/tests/a.e2e.test.ts',
      script: 'test:self-hosting',
      isRunByHarness: false,
    },
  ])('runs $file with $script', ({ file, script, isRunByHarness }) => {
    const runs = planTestRuns([file]);

    expect(runs).toEqual([{ script, files: [file], isRunByHarness }]);
  });

  describe('when a component test changes', () => {
    it('gives its path from the client folder', () => {
      const runs = planTestRuns(['apps/client/tests/A.component.test.tsx']);

      expect(runs[0]?.files).toEqual(['tests/A.component.test.tsx']);
    });
  });

  describe('when files that are not tests change', () => {
    it('runs nothing', () => {
      const runs = planTestRuns(['e2e/_fixtures/layout.ts', 'README.md']);

      expect(runs).toEqual([]);
    });
  });
});
