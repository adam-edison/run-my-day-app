import dedent from 'dedent';
import { describe, expect, it } from 'vitest';

import { listTypeLocationMessages } from '../_fixtures/type-location-linter';

describe('local/require-types-in-domain-file schema types', () => {
  describe('when a type is inferred from a schema in the same file', () => {
    it('accepts a z.infer alias', () => {
      const code = dedent`
        const taskSchema = z.object({ id: z.string() });
        export type Task = z.infer<typeof taskSchema>;
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual([]);
    });

    it('accepts a z.input alias', () => {
      const code = dedent`
        export const taskSchema = z.object({ id: z.string() });
        type TaskInput = z.input<typeof taskSchema>;
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual([]);
    });

    it('accepts a z.output alias', () => {
      const code = dedent`
        const taskSchema = z.object({ id: z.string() });
        type TaskOutput = z.output<typeof taskSchema>;
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual([]);
    });
  });

  describe('when a nested type has the name of the schema', () => {
    it('accepts the alias of the outer schema', () => {
      const code = dedent`
        const Task = z.string();
        function load() {
          type Task = z.infer<typeof Task>;
        }
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual([]);
    });

    it('reports a nested const of that name', () => {
      const code = dedent`
        const Task = z.string();
        function load() {
          const Task = z.number();
          type Task = z.infer<typeof Task>;
        }
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual(['Declare "Task" in a .domain.ts file.']);
    });
  });

  describe('when a type is not inferred from a local schema', () => {
    it('reports an alias of an imported schema', () => {
      const code = dedent`
        import { taskSchema } from './task.schema';
        export type Task = z.infer<typeof taskSchema>;
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual(['Declare "Task" in a .domain.ts file.']);
    });

    it('reports an alias of a nested schema', () => {
      const code = dedent`
        export function load() {
          const taskSchema = z.object({ id: z.string() });
          type Task = z.infer<typeof taskSchema>;
        }
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual(['Declare "Task" in a .domain.ts file.']);
    });

    it('reports an alias of a shadowing schema', () => {
      const code = dedent`
        const taskSchema = z.string();
        function load() {
          const taskSchema = z.number();
          type Task = z.infer<typeof taskSchema>;
        }
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual(['Declare "Task" in a .domain.ts file.']);
    });

    it('reports an alias that is not z.infer', () => {
      const code = dedent`
        const taskSchema = z.object({ id: z.string() });
        export type Task = Partial<typeof taskSchema>;
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual(['Declare "Task" in a .domain.ts file.']);
    });
  });
});
