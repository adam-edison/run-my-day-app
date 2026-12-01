import dedent from 'dedent';
import { Linter } from 'eslint';
import { describe, expect, it } from 'vitest';

import { localPlugin } from '../../src/eslint-rules/local-plugin';

const linter = new Linter();

function listRestrictedSyntaxMessages(code: string): string[] {
  const config: Linter.Config = {
    plugins: { local: localPlugin },
    rules: { 'local/no-restricted-test-syntax': 'error' },
  };
  const messages = linter.verify(code, config);
  return messages.map(message => message.message);
}

describe('local/no-restricted-test-syntax', () => {
  describe('with a ternary', () => {
    it('reports the ternary', () => {
      const code = "export const label = ready ? 'yes' : 'no';\n";
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([
        'Ternary expressions are not allowed in test files. Use node assert instead.',
      ]);
    });
  });

  describe('with an if statement', () => {
    it('reports the if statement', () => {
      const code = dedent`
        if (ready) {
          start();
        }
      `;
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([
        'If statements are not allowed in test files. Use node assert instead.',
      ]);
    });
  });

  describe('with a switch statement', () => {
    it('reports the switch statement', () => {
      const code = dedent`
        switch (kind) {
          case 'start':
            start();
        }
      `;
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([
        'Switch statements are not allowed in test files. Use node assert instead.',
      ]);
    });
  });

  describe('with a logical operator', () => {
    it('reports each operator', () => {
      const operators = ['&&', '||', '??'];
      const operatorMessage =
        'The &&, ||, and ?? operators are not allowed in test files. Use node assert instead.';

      for (const operator of operators) {
        const code = `export const value = first ${operator} second;\n`;
        const messages = listRestrictedSyntaxMessages(code);
        expect.soft(messages, operator).toEqual([operatorMessage]);
      }
    });
  });

  describe('with optional chaining', () => {
    it('reports nothing', () => {
      const code = 'export const value = result?.issues;\n';
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([]);
    });
  });

  describe('with a call result passed to another call', () => {
    it('reports the call', () => {
      const code = 'expect(parseConfig(env));\n';
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([
        'Store the call result in a variable before passing the result to another call.',
      ]);
    });
  });

  describe('with an awaited call result passed to another call', () => {
    it('reports the awaited call', () => {
      const code = 'async () => expect(await isPortInUse(port));\n';
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([
        'Store the call result in a variable before passing the result to another call.',
      ]);
    });
  });

  describe('with a stored call result passed to another call', () => {
    it('reports nothing', () => {
      const code = dedent`
        const config = parseConfig(env);
        expect(config).toEqual(defaultConfig);
      `;
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([]);
    });
  });

  describe('with a callback passed to expect', () => {
    it('reports the callback', () => {
      const code = 'expect(() => checkSettingEdit(edit)).toThrow(SettingValidationError);\n';
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([
        'Store the callback in a variable before passing the callback to expect.',
      ]);
    });
  });

  describe('with a stored callback passed to expect', () => {
    it('reports nothing', () => {
      const code = dedent`
        const checkEdit = () => checkSettingEdit(edit);
        expect(checkEdit).toThrow(SettingValidationError);
      `;
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([]);
    });
  });

  describe('with a callback passed to a call other than expect', () => {
    it('reports nothing', () => {
      const code = "it('starts', () => start());\n";
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([]);
    });
  });

  describe('with a parameterized test', () => {
    it('reports each parameterized test call', () => {
      const testCalls = ['it.each', 'test.each', 'describe.each', 'it.for', 'test.for'];
      const parameterizedMessage =
        'Parameterized tests are not allowed. Loop over the inputs with one expect.soft for a pure function, or write one it block per input.';

      for (const testCall of testCalls) {
        const code = `${testCall}([1])('starts %i', () => start());\n`;
        const messages = listRestrictedSyntaxMessages(code);
        expect.soft(messages, testCall).toEqual([parameterizedMessage]);
      }
    });
  });

  describe('with a test modifier other than each or for', () => {
    it('reports nothing', () => {
      const code = "it.concurrent('starts', () => start());\n";
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([]);
    });
  });
});
