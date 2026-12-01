import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { playwrightConfigs } from '../src/playwright-configs';

const linter = new Linter({ cwd: '/repo' });

function listPlaywrightRuleIds(code: string, filePath: string): (string | null)[] {
  const configs: Linter.Config[] = [
    { files: ['**/*.ts'], languageOptions: { parser: tseslint.parser } },
    ...playwrightConfigs,
  ];
  const messages = linter.verify(code, configs, `/repo/${filePath}`);
  return messages.map(message => message.ruleId);
}

describe('playwrightConfigs', () => {
  describe('when an e2e test waits a fixed time', () => {
    it('reports no-wait-for-timeout', () => {
      const code = [
        "import { test } from '@playwright/test';",
        '',
        "test('opens the page', async ({ page }) => {",
        "  await page.goto('/app/');",
        '  await page.waitForTimeout(500);',
        '});',
        '',
      ].join('\n');

      const ruleIds = listPlaywrightRuleIds(code, 'e2e/home.spec.ts');

      expect(ruleIds).toContain('playwright/no-wait-for-timeout');
    });
  });

  describe('when a unit test in the e2e folder waits a fixed time', () => {
    it('reports nothing', () => {
      const code = 'await page.waitForTimeout(500);\n';
      const ruleIds = listPlaywrightRuleIds(code, 'e2e/home.unit.test.ts');
      expect(ruleIds).toEqual([]);
    });
  });
});
