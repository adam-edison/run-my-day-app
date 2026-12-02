import 'varlock/auto-load';

import { init } from '@sentry/node';

import { parseConfig } from './config';
import { hasSentryDsn, toSentryOptions } from './monitoring/sentry-options';

const { sentry } = parseConfig(process.env);

if (hasSentryDsn(sentry)) {
  init(toSentryOptions(sentry));
}
