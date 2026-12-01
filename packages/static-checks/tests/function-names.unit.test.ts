import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { sourceRestrictions } from '../src/syntax-restrictions';
import { functionNameConvention } from '../src/function-names';

const NAMING_RULE = '@typescript-eslint/naming-convention';
const SYNTAX_RULE = 'no-restricted-syntax';

const linter = new Linter();

function listRuleIds(code: string): (string | null)[] {
  const config: Linter.Config = {
    languageOptions: { parser: tseslint.parser },
    plugins: { '@typescript-eslint': tseslint.plugin },
    rules: {
      [NAMING_RULE]: ['error', ...functionNameConvention],
      [SYNTAX_RULE]: ['error', ...sourceRestrictions],
    },
  };
  const messages = linter.verify(code, config);
  return messages.map(message => message.ruleId);
}

describe('function names', () => {
  describe('when the first word is an allowed word', () => {
    it('accepts each allowed first word', () => {
      const names = ['findEnvValueLeaks', 'check', 'toChangeset', 'isEnvPath', 'hasRestParam'];

      for (const name of names) {
        const declaration = listRuleIds(`function ${name}() {}\n`);
        const arrow = listRuleIds(`const ${name} = () => 1;\n`);
        expect.soft({ declaration, arrow }, name).toEqual({ declaration: [], arrow: [] });
      }
    });
  });

  describe('when the first word is not an allowed word', () => {
    it('reports each other first word', () => {
      const names = ['leaksInFile', 'byPath'];

      for (const name of names) {
        const declaration = listRuleIds(`function ${name}() {}\n`);
        const arrow = listRuleIds(`const ${name} = () => 1;\n`);
        expect
          .soft({ declaration, arrow }, name)
          .toEqual({ declaration: [NAMING_RULE], arrow: [SYNTAX_RULE] });
      }
    });
  });

  describe('when an allowed word starts a longer first word', () => {
    it('reports "is" inside isolateRepo', () => {
      const declaration = listRuleIds('function isolateRepo() {}\n');
      const arrow = listRuleIds('const isolateRepo = () => 1;\n');
      expect({ declaration, arrow }).toEqual({ declaration: [NAMING_RULE], arrow: [SYNTAX_RULE] });
    });
  });

  describe('with a const that is not a function', () => {
    it('accepts a noun as the name', () => {
      const ruleIds = listRuleIds('const leaks = [];\n');
      expect(ruleIds).toEqual([]);
    });
  });
});
