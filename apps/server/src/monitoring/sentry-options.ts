import {
  type Breadcrumb,
  type ErrorEvent,
  type EventHint,
  type NodeOptions,
  pinoIntegration,
} from '@sentry/node';

import type { SentryConfig } from '../config';
import { toErrorSummary } from '../logging/error-summary';

export function hasSentryDsn({ dsn }: SentryConfig): boolean {
  return dsn !== '';
}

export function toSentryOptions({ dsn, release }: SentryConfig): NodeOptions {
  return {
    dsn,
    release,
    includeServerName: false,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
    },
    integrations: [
      pinoIntegration({ log: { levels: ['info', 'warn', 'error'] }, error: { levels: ['error'] } }),
    ],
    beforeSend: removeErrorEventDetails,
    beforeBreadcrumb: removeBreadcrumbDetails,
  };
}

export function removeErrorEventDetails(event: ErrorEvent, hint: EventHint): ErrorEvent {
  const exceptions = event.exception?.values ?? [];
  const summary = toErrorSummary(hint.originalException);
  exceptions.forEach(exception => {
    exception.value = summary;
  });
  delete event.request;
  delete event.message;
  delete event.user;
  return event;
}

export function removeBreadcrumbDetails(breadcrumb: Breadcrumb): Breadcrumb {
  const { category, type, level, timestamp } = breadcrumb;
  return { category, type, level, timestamp };
}
