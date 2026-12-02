import express, { type Express, type Request, type Response } from 'express';

import type { ServerConfig } from '../config';

export const CROSS_ORIGIN_ISOLATION_HEADERS = {
  'Cross-Origin-Embedder-Policy': 'credentialless',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

export class WebHostingMiddleware {
  private readonly webDirectory: string | undefined;

  constructor({ config }: { config: ServerConfig }) {
    this.webDirectory = config.webDirectory;
  }

  register(app: Express): void {
    const webDirectory = this.webDirectory;

    if (webDirectory === undefined) {
      return;
    }

    const anyWebAppPath = '/{*path}';
    const sendWebAppPage = (_request: Request, response: Response): void =>
      this.sendWebAppPage({ response, webDirectory });

    app.use(express.static(webDirectory, { setHeaders: setCrossOriginIsolationHeaders }));
    app.get(anyWebAppPath, sendWebAppPage);
  }

  sendWebAppPage({ response, webDirectory }: { response: Response; webDirectory: string }): void {
    const webAppPage = 'index.html';
    response.sendFile(webAppPage, { root: webDirectory, headers: CROSS_ORIGIN_ISOLATION_HEADERS });
  }
}

function setCrossOriginIsolationHeaders(response: Response): void {
  response.set(CROSS_ORIGIN_ISOLATION_HEADERS);
}
