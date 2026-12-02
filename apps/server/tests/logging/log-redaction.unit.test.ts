import { describe, expect, it } from 'vitest';

import { createLogger } from '../../src/logging/logger';
import { LogDestinationFake } from '../_fakes/logging/log-destination.fake';
import { INFO_LOG_CONFIG } from '../_fixtures/server-config';

const secretDetails = {
  password: 'secret-password',
  token: 'secret-token',
  account: { accessToken: 'secret-access', refreshToken: 'secret-refresh', idToken: 'secret-id' },
  session: { sessionToken: 'secret-session' },
  request: {
    headers: { authorization: 'Bearer secret-bearer', cookie: 'session=secret-cookie' },
  },
  response: { headers: { 'set-cookie': 'session=secret-set-cookie' } },
};

describe('when a log line has secret fields', () => {
  it('removes every secret value', () => {
    const logDestination = new LogDestinationFake();
    const logger = createLogger({ config: INFO_LOG_CONFIG, logDestination });
    logger.info(secretDetails, 'Signed in');
    const output = logDestination.lines.join('');
    const lineCount = logDestination.lines.length;
    expect({ lineCount, hasSecret: output.includes('secret-') }).toEqual({
      lineCount: 1,
      hasSecret: false,
    });
  });
});
