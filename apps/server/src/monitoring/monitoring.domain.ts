import type { Breadcrumb, ErrorEvent, EventHint } from '@sentry/node';
import type { Express } from 'express';

import type { SentryConfig } from '../app-config.domain';
import { toErrorSummary } from '../logging/logging.domain';

export interface SentryClientInterface {
  start(): void;
  registerErrorHandler(app: Express): void;
}

export interface EnabledSentryConfig extends SentryConfig {
  dsn: string;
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
