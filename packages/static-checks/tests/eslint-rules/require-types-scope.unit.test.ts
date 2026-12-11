import dedent from 'dedent';
import { describe, expect, it } from 'vitest';

import { listTypeLocationMessages } from '../_fixtures/type-location-linter';

describe('type declaration scope', () => {
  describe('when a type is declared in a nested scope', () => {
    it('reports a type shadowing an input type', () => {
      const code = dedent`
      interface Input { clock: Clock }
      class Service { constructor(input: Input) {} }
      function create() {
        interface Input { id: string }
      }
    `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual(['Declare "Input" in a .domain.ts file.']);
    });

    it('reports an alias shadowing a table type', () => {
      const code = dedent`
      type Task = typeof task.$inferSelect;
      function create() {
        type Task = { id: string };
      }
    `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.repository.ts');
      expect(messages).toEqual(['Declare "Task" in a .domain.ts file.']);
    });

    it('reports an interface in a namespace', () => {
      const code = 'namespace Store { export interface Entry { id: string } }';

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual(['Declare "Entry" in a .domain.ts file.']);
    });
  });

  describe('when a constructor uses a local type', () => {
    it('accepts an overload parameter type', () => {
      const code = dedent`
        interface Input { clock: Clock }
        class Service {
          constructor(input: Input);
          constructor(input: unknown) {}
        }
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual([]);
    });

    it('accepts a rest parameter type', () => {
      const code = dedent`
        type Inputs = [clock: Clock];
        class Service { constructor(...inputs: Inputs) {} }
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual([]);
    });

    it('accepts a generic input interface', () => {
      const code = dedent`
        interface Input<Value> { value: Value }
        class Service { constructor(input: Input<string>) {} }
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual([]);
    });
  });
});
