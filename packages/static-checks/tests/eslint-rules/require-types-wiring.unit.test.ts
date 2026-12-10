import { describe, expect, it } from 'vitest';

import { listTypeLocationMessages } from '../_fixtures/type-location-linter';

describe('local/require-types-in-domain-file wiring', () => {
  describe('when an interface and a type alias are declared in a container, router, middleware, or test fixture file', () => {
    it('accepts them in a container file', () => {
      const code = 'interface Services { service: Service }\ntype Container = Services;\n';
      const messages = listTypeLocationMessages(code, 'apps/server/src/app.container.ts');
      expect(messages).toEqual([]);
    });

    it('accepts them in a router file', () => {
      const code = 'interface ApiContext { scope: RequestScope }\ntype Scope = RequestScope;\n';
      const messages = listTypeLocationMessages(code, 'apps/server/src/api/api.router.ts');
      expect(messages).toEqual([]);
    });

    it('accepts them in a middleware file', () => {
      const code = 'interface Handler { handle(): void }\ntype MiddlewareHandler = Handler;\n';
      const messages = listTypeLocationMessages(
        code,
        'apps/server/src/api/api-handler.middleware.ts'
      );
      expect(messages).toEqual([]);
    });

    it('accepts them in a server test fixture', () => {
      const code = 'interface Setup { fake: Fake }\ntype Result = Setup;\n';
      const path = 'apps/server/tests/_fixtures/database/setup.ts';
      const messages = listTypeLocationMessages(code, path);
      expect(messages).toEqual([]);
    });

    it('accepts them in an end-to-end fixture', () => {
      const code = 'interface Setup { fake: Fake }\ntype Result = Setup;\n';
      const messages = listTypeLocationMessages(code, 'e2e/_fixtures/setup.ts');
      expect(messages).toEqual([]);
    });
  });

  describe('when an interface is declared in a fixture folder inside src', () => {
    it('reports an interface in src/_fixtures', () => {
      const code = 'interface Setup { fake: Fake }\n';
      const messages = listTypeLocationMessages(code, 'apps/server/src/_fixtures/setup.ts');
      expect(messages).toEqual(['Declare "Setup" in a .domain.ts file.']);
    });
  });
});
