import dedent from 'dedent';
import { Linter } from 'eslint';
import { describe, expect, it } from 'vitest';

import { requestParsingRestrictions, sourceRestrictions } from '../src/syntax-restrictions';

const linter = new Linter();

function listRestrictedSyntaxMessages(code: string): string[] {
  const config: Linter.Config = {
    rules: { 'no-restricted-syntax': ['error', ...sourceRestrictions] },
  };
  const messages = linter.verify(code, config);
  return messages.map(message => message.message);
}

function listRequestParsingMessages(code: string): string[] {
  const config: Linter.Config = {
    rules: { 'no-restricted-syntax': ['error', ...requestParsingRestrictions] },
  };
  const messages = linter.verify(code, config);
  return messages.map(message => message.message);
}

describe('requestParsingRestrictions', () => {
  describe('when the code calls a parse method', () => {
    it('reports each parse call', () => {
      const codes = [
        'bodySchema.parse(request.body);\n',
        'bodySchema.safeParse(request.body);\n',
        'JSON.parse(request.body);\n',
      ];

      for (const code of codes) {
        const messages = listRequestParsingMessages(code);
        expect
          .soft(messages, code)
          .toEqual(['Parse the request in the request file of the feature.']);
      }
    });
  });

  describe('when the code calls another method', () => {
    it('reports nothing', () => {
      const code = 'settingService.update(setting);\n';
      const messages = listRequestParsingMessages(code);
      expect(messages).toEqual([]);
    });
  });
});

describe('sourceRestrictions', () => {
  describe('when a logical OR chains three values', () => {
    it('reports the chained OR', () => {
      const code = 'export const value = first || second || third;\n';
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual(['No chained logical OR. Extract to variables.']);
    });
  });

  describe('when nullish coalescing chains three values', () => {
    it('reports the chained nullish coalescing', () => {
      const code = 'export const value = first ?? second ?? third;\n';
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual(['No chained nullish coalescing. Extract to variables.']);
    });
  });

  describe('when a logical return contains a call', () => {
    it('reports the call in the return', () => {
      const code = dedent`
        export function value() {
          return ready && start();
        }
      `;
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([
        'No function calls in logical return expressions. Extract to a variable.',
      ]);
    });
  });

  describe('when an if is nested', () => {
    it('reports an if inside another if', () => {
      const code = dedent`
        if (ready) {
          if (waiting) {
            start();
          }
        }
      `;
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([
        'Nested if statements are not allowed. Use early returns or extract functions.',
      ]);
    });

    it('reports an else if', () => {
      const code = dedent`
        if (ready) {
          start();
        } else if (waiting) {
          wait();
        }
      `;
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([
        'Nested if statements are not allowed. Use early returns or extract functions.',
      ]);
    });
  });

  describe('when a compound if condition contains a call', () => {
    it('reports the call in the condition', () => {
      const code = dedent`
        if (ready && isOpen()) {
          start();
        }
      `;
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([
        'No function calls in compound if conditions. Extract to variables.',
      ]);
    });
  });

  describe('when the if condition is a single call', () => {
    it('reports nothing', () => {
      const code = dedent`
        if (isOpen()) {
          start();
        }
      `;
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([]);
    });
  });

  describe('when calls nest 4 deep as arguments', () => {
    it('reports the nested calls', () => {
      const code = 'report(format(group(sort(files))));\n';
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([
        'Too many nested function calls as arguments. Extract intermediate results into variables.',
      ]);
    });
  });

  describe('with a method chain', () => {
    it('reports nothing', () => {
      const code = 'files.sort().reverse().slice().join();\n';
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([]);
    });
  });

  describe('when a ternary is a call argument', () => {
    it('reports the ternary argument', () => {
      const code = 'report(ready ? first : second);\n';
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual(['Ternary arguments are not allowed. Extract to a variable.']);
    });
  });

  describe('when a ternary slot contains a call', () => {
    it('reports the call in the slot', () => {
      const code = 'export const value = ready ? first() : second;\n';
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual(['Ternary slots must be variables or literals only.']);
    });
  });

  describe('when a generator function yields a value', () => {
    it('reports the generator and the yield', () => {
      const code = dedent`
        export function* listFiles() {
          yield 'first.mp3';
        }
      `;
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([
        'Generator functions are not allowed. Return an array instead.',
        'Yield expressions are not allowed. Add each value to an array instead.',
      ]);
    });

    it('reports an async generator method', () => {
      const code = dedent`
        export class FolderWalk {
          async *listFiles() {
            yield 'first.mp3';
          }
        }
      `;
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([
        'Generator functions are not allowed. Return an array instead.',
        'Yield expressions are not allowed. Add each value to an array instead.',
      ]);
    });
  });

  describe('when the ternary slots are variables or literals', () => {
    it('reports nothing', () => {
      const code = "export const value = ready ? first : 'none';\n";
      const messages = listRestrictedSyntaxMessages(code);
      expect(messages).toEqual([]);
    });
  });
});
