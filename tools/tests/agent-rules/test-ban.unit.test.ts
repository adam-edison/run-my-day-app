import { describe, expect, it } from 'vitest';

import { hasTestStart } from '../../agent-rules/test-ban.domain';

describe('the commands that start tests', () => {
  it.each([
    'npm run test:unit',
    'npm run test:component -- tests/A.component.test.tsx',
    'npm test',
    'npm --prefix apps/client run test:component',
    'npm run test:e2e e2e/tasks.e2e.test.ts 2>&1 | tail -20',
    'npx vitest run --project unit',
    'npx --yes playwright test e2e/tasks.e2e.test.ts',
    'npm exec -- jest',
    'node_modules/.bin/playwright test --output test-results/b e2e/run-routine',
    '"/work/node_modules/.bin/vitest" related src/a.ts',
    'node node_modules/vitest/vitest.mjs run',
    'node node_modules/@playwright/test/node_modules/playwright/cli.js test',
    'cd apps/client && npx jest',
    '(npm run lint:check) & (npm run test:component)',
    'CI=true timeout 60 npx vitest run',
    'for i in 1 2; do npx playwright test step-rows; done',
    'echo "$(npx vitest run)"',
    'bash -c "npx playwright test"',
    'ls e2e | xargs npx playwright test',
    'doppler run -- npm run test:boundary',
    'node --test',
  ])('stops %s', command => {
    expect(hasTestStart(command, () => undefined)).toBe(true);
  });

  it.each([
    'node_modules/.bin/tsx tools/harness/run-harness-test.script.ts --failed',
    'npm run lint:check',
    'npm run test:e2e:install',
    'npx playwright install chromium',
    'npx playwright show-report',
    'rg "npx vitest run" README.md',
    'rg -n vitest package.json',
    'git commit -m "test: run npx playwright test once"',
    'git add tools/tests/a.unit.test.ts',
    'cat vitest.config.ts',
    "cat > /tmp/plan.md <<'EOF'\nnpm run test:unit\nEOF",
  ])('allows %s', command => {
    expect(hasTestStart(command, () => undefined)).toBe(false);
  });

  describe('when a command runs a script file that an agent wrote', () => {
    it.each([
      "spawnSync('npx', ['playwright', 'test', ...files]);",
      'npx vitest run "$1"',
      "execSync('npm run test:e2e')",
    ])('stops it when the file holds %s', text => {
      const files = new Map([['working-files/796/run-e2e.mjs', text]]);
      const command = 'time node working-files/796/run-e2e.mjs tasks';

      expect(hasTestStart(command, path => files.get(path))).toBe(true);
    });

    it('allows it when the file only opens a browser', () => {
      const text = "import { chromium } from '@playwright/test';";

      expect(hasTestStart('node working-files/796/look.mjs', () => text)).toBe(false);
    });
  });
});
