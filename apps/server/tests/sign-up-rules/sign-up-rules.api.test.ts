import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { TEST_CONFIG } from '../_fixtures/server-config';
import { createTestApp } from '../_fixtures/test-app.container';

describe('sign-up rules API', () => {
  it.each([true, false])(
    'answers without a sign-in that the need for a code is %s',
    async isInvitationCodeRequired => {
      const authentication = { ...TEST_CONFIG.authentication, isInvitationCodeRequired };
      const app = createTestApp({ ...TEST_CONFIG, authentication });

      const response = await request(app).get('/api/sign-up-rules').set('X-CSRF-Token', 'orpc');

      expect({ status: response.status, body: response.body }).toEqual({
        status: 200,
        body: { needsInvitationCode: isInvitationCodeRequired },
      });
    }
  );
});
