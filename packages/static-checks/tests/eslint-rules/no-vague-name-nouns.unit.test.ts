import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { localPlugin } from '../../src/eslint-rules/local-plugin';

const linter = new Linter();

function listVagueNounMessages(code: string): string[] {
  const config: Linter.Config = {
    languageOptions: { parser: tseslint.parser },
    plugins: { local: localPlugin },
    rules: { 'local/no-vague-name-nouns': 'error' },
  };
  const messages = linter.verify(code, config);
  return messages.map(message => message.message);
}

function createVagueNounMessage(noun: string): string {
  return `Replace "${noun}" in the name with a noun that states the content, such as EnvValueLocation instead of ValueHit.`;
}

describe('local/no-vague-name-nouns', () => {
  describe('when a declared name contains a vague noun as a word', () => {
    it('reports the noun of each declared name', () => {
      const examples = [
        { code: 'interface FileReadOutcome {}\n', noun: 'Outcome' },
        { code: 'type ValueHit = { line: number };\n', noun: 'Hit' },
        { code: 'class SearchHits {}\n', noun: 'Hits' },
        { code: 'enum StepOutcomes { Done }\n', noun: 'Outcomes' },
        { code: 'function countHits() {}\n', noun: 'Hits' },
        { code: 'const readOutcome = () => 1;\n', noun: 'Outcome' },
        { code: 'let outcome = 1;\n', noun: 'Outcome' },
      ];

      for (const { code, noun } of examples) {
        const messages = listVagueNounMessages(code);
        expect.soft(messages, code).toEqual([createVagueNounMessage(noun)]);
      }
    });
  });

  describe('when a vague noun is in lower case or upper case', () => {
    it('reports the noun', () => {
      const codes = ['const hitCount = 1;\n', 'const HIT_COUNT = 1;\n', 'const totalHIT = 1;\n'];

      for (const code of codes) {
        const messages = listVagueNounMessages(code);
        expect.soft(messages, code).toEqual([createVagueNounMessage('Hit')]);
      }
    });
  });

  describe('when a digit follows a vague noun', () => {
    it('reports the noun', () => {
      const codes = [
        'const hit2 = 1;\n',
        'type ValueHit2Line = number;\n',
        'const HIT2_COUNT = 1;\n',
      ];

      for (const code of codes) {
        const messages = listVagueNounMessages(code);
        expect.soft(messages, code).toEqual([createVagueNounMessage('Hit')]);
      }
    });
  });

  describe('when a parameter or a destructured name has a vague noun', () => {
    it('reports each name', () => {
      const codes = [
        'function save(outcome: number) {}\n',
        'const save = (outcome = 1) => outcome;\n',
        'const { outcome } = step;\n',
        'const [outcome] = steps;\n',
        'function save({ outcome }: Step) {}\n',
      ];

      for (const code of codes) {
        const messages = listVagueNounMessages(code);
        expect.soft(messages, code).toEqual([createVagueNounMessage('Outcome')]);
      }
    });
  });

  describe('when a vague noun is part of a longer word', () => {
    it('reports nothing', () => {
      const codes = [
        'interface Architecture {}\n',
        'const whitespace = 1;\n',
        'function hitch() {}\n',
        'const ARCHITECTURE_COUNT = 1;\n',
      ];

      for (const code of codes) {
        const messages = listVagueNounMessages(code);
        expect.soft(messages, code).toEqual([]);
      }
    });
  });

  describe('when a name comes from a library', () => {
    it('reports nothing', () => {
      const codes = [
        "import type { SearchHit } from 'library';\n",
        "import { outcome } from 'library';\n",
        'const count = result.hits.length;\n',
        'const options = { hitSlop: 8 };\n',
      ];

      for (const code of codes) {
        const messages = listVagueNounMessages(code);
        expect.soft(messages, code).toEqual([]);
      }
    });
  });

  describe('when a destructured name with a vague noun is renamed', () => {
    it('reports nothing', () => {
      const messages = listVagueNounMessages('const { outcome: buildResult } = step;\n');
      expect(messages).toEqual([]);
    });
  });
});
