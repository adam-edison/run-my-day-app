import { describe, expect, it } from 'vitest';

import { planTestRuns, toRepositoryPath, toScriptPath } from '../../harness/test-kinds.domain';

describe('the test runs for a list of files', () => {
  it.each([
    { file: 'packages/core/tests/a.unit.test.ts', script: 'test:unit' },
    { file: 'apps/server/tests/a.api.test.ts', script: 'test:api' },
    { file: 'apps/client/tests/A.component.test.tsx', script: 'test:component' },
    { file: 'apps/server/tests/a.boundary.test.ts', script: 'test:boundary' },
    { file: 'self-hosting/tests/a.e2e.test.ts', script: 'test:self-hosting' },
    { file: 'self-hosting/tests/a.boundary.test.ts', script: 'test:boundary' },
    { file: 'e2e/a.e2e.test.ts', script: 'test:e2e' },
  ])('runs $file with $script', ({ file, script }) => {
    const runs = planTestRuns([file]);

    expect(runs).toEqual([{ script, files: [file] }]);
  });

  it('runs the fast tests before the browser tests', () => {
    const runs = planTestRuns(['e2e/a.e2e.test.ts', 'packages/core/tests/a.unit.test.ts']);

    expect(runs.map(run => run.script)).toEqual(['test:unit', 'test:e2e']);
  });

  it('runs nothing for files that are not tests', () => {
    const runs = planTestRuns(['e2e/_fixtures/layout.ts', 'README.md']);

    expect(runs).toEqual([]);
  });
});

describe('the path of a component test', () => {
  it('starts at the client folder for its script, and at the repository folder elsewhere', () => {
    const file = 'apps/client/tests/A.component.test.tsx';

    expect(toScriptPath(file)).toBe('tests/A.component.test.tsx');
    expect(toRepositoryPath('tests/A.component.test.tsx')).toBe(file);
  });
});
