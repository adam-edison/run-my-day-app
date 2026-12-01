import type { Linter } from 'eslint';
import playwright from 'eslint-plugin-playwright';

const errorPlaywrightRuleNames = [
  'consistent-spacing-between-blocks',
  'expect-expect',
  'max-nested-describe',
  'missing-playwright-await',
  'no-conditional-expect',
  'no-conditional-in-test',
  'no-duplicate-hooks',
  'no-duplicate-slow',
  'no-element-handle',
  'no-eval',
  'no-focused-test',
  'no-force-option',
  'no-identical-title',
  'no-nested-step',
  'no-networkidle',
  'no-nth-methods',
  'no-page-pause',
  'no-skipped-test',
  'no-standalone-expect',
  'no-unnecessary-assertions',
  'no-unsafe-references',
  'no-unused-locators',
  'no-useless-await',
  'no-useless-not',
  'no-wait-for-navigation',
  'no-wait-for-selector',
  'no-wait-for-timeout',
  'prefer-hooks-in-order',
  'prefer-hooks-on-top',
  'prefer-locator',
  'prefer-to-have-count',
  'prefer-to-have-length',
  'prefer-web-first-assertions',
  'valid-describe-callback',
  'valid-expect',
  'valid-expect-in-promise',
  'valid-test-tags',
  'valid-title',
  'max-expects',
  'no-action-timeout',
  'no-commented-out-tests',
  'no-export',
  'no-magic-timeouts',
  'no-slowed-test',
  'no-template-literal-title',
  'no-test-return-statement',
  'prefer-comparison-matcher',
  'prefer-ending-with-an-expect',
  'prefer-equality-matcher',
  'prefer-lowercase-title',
  'prefer-native-locators',
  'prefer-strict-equal',
  'prefer-to-be',
  'prefer-to-contain',
  'require-annotation-reason',
  'require-hook',
  'require-to-pass-timeout',
  'require-to-throw-message',
];

const turnedOffPlaywrightRuleNames = [
  'no-hooks',
  'no-get-by-title',
  'no-restricted-matchers',
  'no-restricted-locators',
  'no-restricted-roles',
  'require-soft-assertions',
  'require-tags',
  'require-top-level-describe',
];

const elementWithoutRoleSelectors = ['html', 'body', 'link[rel="manifest"]', 'audio', 'svg'];
const currentStateSelectors = ['[aria-current="page"]', '[aria-current="true"]'];
const allowedRawSelectors = [...elementWithoutRoleSelectors, ...currentStateSelectors];
const rawLocatorRuleEntry: [string, Linter.RuleEntry] = [
  'playwright/no-raw-locators',
  ['error', { allowed: allowedRawSelectors }],
];

const errorRuleEntries = errorPlaywrightRuleNames.map(toErrorRuleEntry);
const turnedOffRuleEntries = turnedOffPlaywrightRuleNames.map(toTurnedOffRuleEntry);
const playwrightRuleEntries = [...errorRuleEntries, rawLocatorRuleEntry, ...turnedOffRuleEntries];

const playwrightConfig: Linter.Config = {
  files: ['e2e/**'],
  ignores: ['e2e/**/*.unit.test.ts', 'e2e/**/*.boundary.test.ts'],
  plugins: { playwright },
  rules: Object.fromEntries(playwrightRuleEntries),
};

export const playwrightConfigs: Linter.Config[] = [playwrightConfig];

function toErrorRuleEntry(ruleName: string): [string, Linter.RuleEntry] {
  return [`playwright/${ruleName}`, 'error'];
}

function toTurnedOffRuleEntry(ruleName: string): [string, Linter.RuleEntry] {
  return [`playwright/${ruleName}`, 'off'];
}
