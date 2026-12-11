import { extname } from 'node:path';

import express, { type Express, type NextFunction, type Request, type Response } from 'express';

import type { AppConfig } from '../app-config.domain';

const NOT_FOUND = 404;

const CROSS_ORIGIN_ISOLATION_HEADERS = {
  'Cross-Origin-Embedder-Policy': 'credentialless',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

export class WebHostingMiddleware {
  private readonly webDirectory: string | undefined;

  constructor({ config }: { config: AppConfig }) {
    this.webDirectory = config.webDirectory;
  }

  register(app: Express): void {
    const webDirectory = this.webDirectory;

    if (webDirectory === undefined) {
      return;
    }

    const webFiles = express.static(webDirectory, {
      setHeaders: this.setCrossOriginIsolationHeaders,
    });
    app.use(webFiles);

    app.get('/{*path}', (request, response, next) =>
      this.sendWebAppPage({ request, response }, next, webDirectory)
    );
  }

  private sendWebAppPage(
    { request, response }: { request: Request; response: Response },
    next: NextFunction,
    webDirectory: string
  ): void {
    if (extname(request.path) !== '') {
      next();
      return;
    }

    if (!request.accepts('html')) {
      next();
      return;
    }

    const options = { root: webDirectory, headers: CROSS_ORIGIN_ISOLATION_HEADERS };
    response.sendFile('index.html', options, this.finishSendingPage.bind(this, next));
  }

  private setCrossOriginIsolationHeaders(response: Response): void {
    response.set(CROSS_ORIGIN_ISOLATION_HEADERS);
  }

  private finishSendingPage(next: NextFunction, error?: Error): void {
    if (error === undefined) {
      return;
    }

    if ('status' in error && error.status === NOT_FOUND) {
      next();
      return;
    }

    next(error);
  }
}
