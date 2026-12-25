import type { IncomingMessage } from 'node:http';

import type { PageHarness } from '../harness.domain';

const LONGEST_BODY = 20_000_000;
const JSON_TYPE = 'application/json; charset=utf-8';

export interface PageAnswer {
  status: number;
  type: string;
  content: string | Buffer;
}

export class RefusedRequest extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = 'RefusedRequest';
  }
}

export function answerJson(data: unknown, status = 200): PageAnswer {
  return { status, type: JSON_TYPE, content: JSON.stringify(data) };
}

export function requireOwnAddress(harness: PageHarness, request: IncomingMessage): void {
  const { host = '', origin } = request.headers;
  const { localPort } = request.socket;
  const localHosts = [`localhost:${localPort}`, `127.0.0.1:${localPort}`];
  const tailscaleHost = new RegExp(`^[\\w-]+(\\.[\\w-]+)*\\.ts\\.net:${harness.page.httpsPort}$`);
  const isLocal = localHosts.includes(host);

  if (!isLocal && !tailscaleHost.test(host)) {
    throw new RefusedRequest(403, 'This is not an address of the hand test page.');
  }

  const ownOrigin = `${isLocal ? 'http' : 'https'}://${host}`;

  if (request.method !== 'GET' && origin !== ownOrigin) {
    throw new RefusedRequest(403, 'Only the hand test page can change a hand test.');
  }
}

export async function readBody(request: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let length = 0;

  for await (const chunk of request as AsyncIterable<Buffer>) {
    length += chunk.length;

    if (length > LONGEST_BODY) {
      throw new RefusedRequest(413, 'The file is larger than 20 MB.');
    }

    chunks.push(chunk);
  }

  return Buffer.concat(chunks);
}

export async function readJsonBody(request: IncomingMessage): Promise<Record<string, unknown>> {
  const body = await readBody(request);

  try {
    const data: unknown = JSON.parse(body.toString('utf8'));
    return typeof data === 'object' && data !== null ? { ...data } : {};
  } catch {
    throw new RefusedRequest(400, 'The request is not JSON.');
  }
}
