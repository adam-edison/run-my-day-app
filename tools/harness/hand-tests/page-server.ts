import { once } from 'node:events';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';

import type { PageHarness } from '../harness.domain';
import { answerJson, RefusedRequest, requireOwnAddress, type PageAnswer } from './page-request';
import { answerRequest } from './page-routes';

const LOCAL_ADDRESS = '127.0.0.1';
const SAFETY_HEADERS = {
  'cache-control': 'no-store',
  'content-security-policy': "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
};

export async function startPageServer(harness: PageHarness): Promise<Server> {
  const server = createServer((request, response) => {
    void sendAnswer(harness, request, response);
  });
  server.listen(harness.page.port, LOCAL_ADDRESS);
  await once(server, 'listening');
  return server;
}

async function sendAnswer(
  harness: PageHarness,
  request: IncomingMessage,
  response: ServerResponse
): Promise<void> {
  const { status, type, content } = await chooseAnswer(harness, request);
  response.writeHead(status, { ...SAFETY_HEADERS, 'content-type': type });
  response.end(content);
}

async function chooseAnswer(harness: PageHarness, request: IncomingMessage): Promise<PageAnswer> {
  try {
    requireOwnAddress(harness, request);
    return await answerRequest(harness, request);
  } catch (error) {
    if (error instanceof RefusedRequest) {
      return answerJson({ message: error.message }, error.status);
    }

    const details = error instanceof Error ? error.stack : String(error);
    process.stderr.write(`${request.method} ${request.url} failed: ${details}\n`);
    return answerJson({ message: 'The hand test page has a problem.' }, 500);
  }
}
