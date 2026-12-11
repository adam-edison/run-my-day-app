import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';

import { localPlugin } from '../../src/eslint-rules/local-plugin';
import type { RuleMessage } from './lint-results.domain';

const linter = new Linter({ cwd: '/repo' });

export function createLocalRuleMessageLister(ruleName: string) {
  const config: Linter.Config = {
    languageOptions: { parser: tseslint.parser },
    plugins: { local: localPlugin },
    rules: { [`local/${ruleName}`]: 'error' },
  };
  return (code: string): string[] => {
    const messages = linter.verify(code, config);
    return messages.map(message => message.message);
  };
}

export function createFileMessageLister(configs: Linter.Config[]) {
  return (code: string, filePath: string): string[] => {
    const messages = linter.verify(code, configs, `/repo/${filePath}`);
    return messages.map(message => message.message);
  };
}

export function createFileFixer(configs: Linter.Config[]) {
  return (code: string, filePath: string) =>
    linter.verifyAndFix(code, configs, `/repo/${filePath}`);
}

export function createFileRuleMessageLister(configs: Linter.Config[]) {
  return (code: string, filePath: string): RuleMessage[] => {
    const messages = linter.verify(code, configs, `/repo/${filePath}`);
    return messages.map(({ ruleId, message }) => ({ ruleId, message }));
  };
}
