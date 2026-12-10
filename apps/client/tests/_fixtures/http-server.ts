import { once } from 'node:events';
import { createServer, type RequestListener } from 'node:http';

import { onTestFinished } from 'vitest';

export async function startHttpServer(receiveRequest: RequestListener): Promise<string> {
  const server = createServer(receiveRequest);
  server.listen(0, '127.0.0.1');
  onTestFinished(() => {
    server.close();
    server.closeAllConnections();
  });
  await once(server, 'listening');
  const address = server.address();

  if (address === null || typeof address === 'string') {
    throw new Error('Expected an HTTP server address');
  }

  return `http://127.0.0.1:${address.port}`;
}
