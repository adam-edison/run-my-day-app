import { init, type NodeOptions, pinoIntegration, setupExpressErrorHandler } from '@sentry/node';
import type { Express } from 'express';

import type { AppConfig, SentryConfig } from '../app-config.domain';
import {
  type EnabledSentryConfig,
  type SentryClientInterface,
  removeBreadcrumbDetails,
  removeErrorEventDetails,
} from './monitoring.domain';

export class SentryClient implements SentryClientInterface {
  private readonly sentry: SentryConfig;

  constructor({ config }: { config: Pick<AppConfig, 'sentry'> }) {
    this.sentry = config.sentry;
  }

  start(): void {
    const { dsn, release } = this.sentry;

    if (dsn === undefined) {
      return;
    }

    const options = this.toSentryOptions({ dsn, release });
    init(options);
  }

  registerErrorHandler(app: Express): void {
    setupExpressErrorHandler(app);
  }

  private toSentryOptions({ dsn, release }: EnabledSentryConfig): NodeOptions {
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
      integrations: [pinoIntegration({ log: { levels: [] }, error: { levels: ['error'] } })],
      beforeSend: removeErrorEventDetails,
      beforeBreadcrumb: removeBreadcrumbDetails,
    };
  }
}
