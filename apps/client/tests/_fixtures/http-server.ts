import { once } from 'node:events';
import { createServer, type RequestListener } from 'node:http';

import { onTestFinished } from 'vitest';

export async function startHttpServer(receiveRequest: RequestListener): Promise<string> {
  const server = createServer(receiveRequest);
  server.listen(0, '127.0.0.1');

  onTestFinished(() => {
    const closed = server[Symbol.asyncDispose]();
    server.closeAllConnections();
    return closed;
  });
  await once(server, 'listening');
  const address = server.address();

  if (address === null || typeof address === 'string') {
    throw new Error('Expected an HTTP server address');
  }

  const url = new URL('http://127.0.0.1');
  url.port = String(address.port);
  return url.origin;
}

export function startUnresponsiveHttpServer(): Promise<string> {
  return startHttpServer(() => {});
}
