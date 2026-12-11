import { describe, expect, it } from 'vitest';

import { listTypeLocationMessages } from '../_fixtures/type-location-linter';

describe('local/require-types-in-domain-file wiring', () => {
  describe('when an interface and a type alias are declared in a container, router, or middleware file', () => {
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
  });
});
