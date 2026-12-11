import dedent from 'dedent';
import { describe, expect, it } from 'vitest';

import { listTypeLocationMessages } from '../_fixtures/type-location-linter';

describe('local/require-types-in-domain-file', () => {
  describe('when an interface is outside a domain file', () => {
    it('reports an interface in a service file', () => {
      const code = 'export interface Task { id: string }\n';

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual(['Declare "Task" in a .domain.ts file.']);
    });

    it('reports an interface in a component', () => {
      const code = 'interface Props { title: string }\n';

      const messages = listTypeLocationMessages(code, 'apps/client/src/form/SubmitButton.tsx');
      expect(messages).toEqual(['Declare "Props" in a .domain.ts file.']);
    });

    it('reports an interface in a tool file', () => {
      const code = 'interface Refusal { reason: string }\n';

      const messages = listTypeLocationMessages(code, 'tools/pull-request-refusal.ts');
      expect(messages).toEqual(['Declare "Refusal" in a .domain.ts file.']);
    });

    it('reports an interface in a test file', () => {
      const code = 'interface Account { email: string }\n';

      const messages = listTypeLocationMessages(code, 'e2e/sign-in.e2e.test.ts');
      expect(messages).toEqual(['Declare "Account" in a .domain.ts file.']);
    });

    it('reports an interface in a repository', () => {
      const code = 'interface TaskRow { id: string }\n';

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.repository.ts');
      expect(messages).toEqual(['Declare "TaskRow" in a .domain.ts file.']);
    });
  });

  describe('when a type alias is outside a domain file', () => {
    it('reports an object type alias', () => {
      const code = 'type Task = { id: string };\n';

      const messages = listTypeLocationMessages(code, 'packages/core/src/task/task.ts');
      expect(messages).toEqual(['Declare "Task" in a .domain.ts file.']);
    });

    it('reports a union type alias', () => {
      const code = "export type Status = 'open' | 'done';\n";

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual(['Declare "Status" in a .domain.ts file.']);
    });

    it('reports a type in a function body', () => {
      const code = dedent`
        export function save() {
          type Draft = { id: string };
        }
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual(['Declare "Draft" in a .domain.ts file.']);
    });
  });

  describe('when the file is a domain file', () => {
    it('accepts an interface and a type alias', () => {
      const code = 'export interface Task { id: string }\ntype Title = string;\n';

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.domain.ts');
      expect(messages).toEqual([]);
    });
  });

  describe('when a repository declares a table type', () => {
    it('accepts a repository table insert type', () => {
      const code = 'type TaskInsert = typeof task.$inferInsert;\n';

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.repository.ts');
      expect(messages).toEqual([]);
    });

    it('accepts a repository table select type', () => {
      const code = 'export type TaskRow = typeof task.$inferSelect;\n';

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.repository.ts');
      expect(messages).toEqual([]);
    });

    it('accepts a repository Pick of columns', () => {
      const code = "type TaskTitle = Pick<typeof task.$inferSelect, 'title'>;\n";

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.repository.ts');
      expect(messages).toEqual([]);
    });
  });

  describe('when a service file declares a table type', () => {
    it('reports a table type in a service file', () => {
      const code = 'type TaskInsert = typeof task.$inferInsert;\n';

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual(['Declare "TaskInsert" in a .domain.ts file.']);
    });
  });

  describe('when a repository declares a type that is not from a table', () => {
    it('reports a type of a non-table value', () => {
      const code = 'type Client = typeof client.database;\n';

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.repository.ts');
      expect(messages).toEqual(['Declare "Client" in a .domain.ts file.']);
    });
  });

  describe('when a constructor takes the type as its input', () => {
    it('accepts a destructured constructor type', () => {
      const code = dedent`
        interface ServiceInput { clock: Clock }
        class Service { constructor({ clock }: ServiceInput) {} }
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual([]);
    });

    it('accepts a constructor input alias', () => {
      const code = dedent`
        type ServiceInput = { clock: Clock };
        export class Service { constructor(input: ServiceInput) {} }
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual([]);
    });

    it('accepts a private constructor parameter', () => {
      const code = dedent`
        interface ServiceInput { clock: Clock }
        class Service { constructor(private input: ServiceInput) {} }
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual([]);
    });

    it('accepts a defaulted constructor input', () => {
      const code = dedent`
        interface ServiceInput { clock?: Clock }
        class Service { constructor(input: ServiceInput = {}) {} }
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual([]);
    });
  });

  describe('when a type is not the whole constructor input', () => {
    it('reports a type used only by a method', () => {
      const code = dedent`
        interface SaveInput { id: string }
        class Service {
          constructor() {}
          save(input: SaveInput) {}
        }
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual(['Declare "SaveInput" in a .domain.ts file.']);
    });

    it('reports a type nested in the input type', () => {
      const code = dedent`
        interface Clock { now: Date }
        interface ServiceInput { clock: Clock }
        class Service { constructor(input: ServiceInput) {} }
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual(['Declare "Clock" in a .domain.ts file.']);
    });

    it('reports a constructor type in Partial', () => {
      const code = dedent`
        interface ServiceInput { clock: Clock }
        class Service { constructor(input: Partial<ServiceInput>) {} }
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual(['Declare "ServiceInput" in a .domain.ts file.']);
    });

    it('reports a standalone function input type', () => {
      const code = dedent`
        interface ServiceInput { clock: Clock }
        function createService(input: ServiceInput) {}
      `;

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual(['Declare "ServiceInput" in a .domain.ts file.']);
    });
  });

  describe('when a declare module block adds fields to a library', () => {
    it('accepts an interface in the block', () => {
      const code = "declare module 'vitest' { interface ProvidedContext { port: number } }\n";
      const filePath = 'apps/server/src/database/postgres-global-setup.ts';

      const messages = listTypeLocationMessages(code, filePath);
      expect(messages).toEqual([]);
    });

    it('reports an interface next to the block', () => {
      const code = dedent`
        declare module 'vitest' { interface ProvidedContext { port: number } }
        interface Extra { port: number }
      `;
      const filePath = 'apps/server/src/database/postgres-global-setup.ts';

      const messages = listTypeLocationMessages(code, filePath);
      expect(messages).toEqual(['Declare "Extra" in a .domain.ts file.']);
    });
  });

  describe('when an enum or a class is outside a domain file', () => {
    it('accepts an enum and a class', () => {
      const code = 'enum Status { Open }\nclass Task {}\n';

      const messages = listTypeLocationMessages(code, 'apps/server/src/task/task.service.ts');
      expect(messages).toEqual([]);
    });
  });
});
