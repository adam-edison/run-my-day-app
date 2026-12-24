import { once } from 'node:events';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { json } from 'node:stream/consumers';

import { onTestFinished } from 'vitest';

import { CUT_OFF, InTurn, NEVER, Pages, Refusal } from './answers';
import { chooseDefaultAnswer } from './default-answers';

const REPOSITORY_PATH = /^repos\/[^/]+\/[^/]+\/?/;

export interface SentRequest {
  method: string;
  path: string;
  query: Record<string, string>;
  body: unknown;
}

export interface FakeGitHub {
  url: string;
  requests: SentRequest[];
  answers: Record<string, unknown>;
}

export async function startFakeGitHub(
  noteRequest: (request: SentRequest) => void = () => {}
): Promise<FakeGitHub> {
  const github: FakeGitHub = { url: '', requests: [], answers: {} };
  const server = createServer((request, response) => {
    void readRequest(request).then(sent => {
      github.requests.push(sent);
      noteRequest(sent);
      sendAnswer(response, chooseAnswer(github, sent), { github, sent });
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  github.url = `http://127.0.0.1:${port}`;

  onTestFinished(() => {
    server.close();
    server.closeAllConnections();
  });
  return github;
}

async function readRequest(request: IncomingMessage): Promise<SentRequest> {
  const { pathname, searchParams } = new URL(request.url ?? '', 'http://localhost');
  const body = request.method === 'GET' ? undefined : await json(request).catch(() => undefined);
  return {
    method: request.method ?? '',
    path: decodeURIComponent(pathname.slice(1)).replace(REPOSITORY_PATH, ''),
    query: Object.fromEntries(searchParams),
    body,
  };
}

function chooseAnswer({ answers }: FakeGitHub, sent: SentRequest): unknown {
  const key = sent.method === 'GET' ? sent.path : `${sent.method} ${sent.path}`;
  const answer = key in answers ? answers[key] : chooseDefaultAnswer(sent);
  return answer instanceof InTurn ? answer.next() : answer;
}

function sendAnswer(
  response: ServerResponse,
  answer: unknown,
  { github, sent }: { github: FakeGitHub; sent: SentRequest }
): void {
  if (answer === NEVER) {
    return;
  }

  if (answer === CUT_OFF) {
    response.writeHead(200, { 'content-type': 'application/json', 'content-length': '500' });
    response.write('[{"id":', () => response.destroy());
    return;
  }

  if (answer instanceof Refusal) {
    sendJson(response, answer.status, {
      data: { message: answer.message },
      headers: answer.headers,
    });
    return;
  }

  if (answer instanceof Pages) {
    const page = Number(sent.query.page ?? 1);
    const next = `<${github.url}/repos/o/r/${sent.path}?page=${page + 1}>; rel="next"`;
    const links = page < answer.pages.length ? [['link', next]] : [];
    const headers = Object.fromEntries(links) as Record<string, string>;
    sendJson(response, 200, { data: answer.pages[page - 1], headers });
    return;
  }

  if (typeof answer === 'string') {
    response.writeHead(200, { 'content-type': 'text/plain' }).end(answer);
    return;
  }

  sendJson(response, 200, { data: answer, headers: {} });
}

function sendJson(
  response: ServerResponse,
  status: number,
  { data, headers }: { data: unknown; headers: Record<string, string> }
): void {
  const allHeaders = { 'content-type': 'application/json; charset=utf-8', ...headers };
  response.writeHead(status, allHeaders).end(JSON.stringify(data));
}
