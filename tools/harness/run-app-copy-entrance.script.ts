import {
  createServer,
  request as sendRequest,
  type IncomingMessage,
  type ServerResponse,
} from 'node:http';
import { pipeline } from 'node:stream';

import type { EntranceInput } from './app-copy-entrance';

const LONGEST_COOKIE_SECONDS = 34_560_000;
const FOUND = 302;
const BAD_GATEWAY = 502;

const { port, appPort, appVersion, startPath } = JSON.parse(process.argv[1] ?? '') as EntranceInput;
const openedCookie = `run-my-day-app-copy-${port}=${appVersion}`;

const entrance = createServer((request, response) => {
  if (request.url === startPath) {
    startHandTest(request, response);
  } else {
    passToApp(request, response);
  }
});
entrance.listen(port);

function startHandTest(request: IncomingMessage, response: ServerResponse): void {
  const cookies = request.headers.cookie?.split('; ') ?? [];
  const cookieOptions = `Path=${startPath}; Max-Age=${LONGEST_COOKIE_SECONDS}; HttpOnly; SameSite=Lax`;
  const clearing = {
    'clear-site-data': '"storage"',
    'set-cookie': `${openedCookie}; ${cookieOptions}`,
  };
  response.writeHead(FOUND, {
    location: '/',
    'cache-control': 'no-store',
    ...(cookies.includes(openedCookie) ? {} : clearing),
  });
  response.end();
}

function passToApp(request: IncomingMessage, response: ServerResponse): void {
  const { url, method, headers } = request;
  const options = { host: 'localhost', port: appPort, path: url, method, headers, agent: false };
  const appRequest = sendRequest(options, appResponse => {
    response.writeHead(appResponse.statusCode ?? BAD_GATEWAY, appResponse.rawHeaders);
    response.flushHeaders();
    pipeline(appResponse, response, () => {});
  });
  appRequest.on('error', () => refuse(response));
  response.on('close', () => appRequest.destroy());
  request.pipe(appRequest);
}

function refuse(response: ServerResponse): void {
  if (response.headersSent) {
    response.destroy();
    return;
  }

  response.writeHead(BAD_GATEWAY);
  response.end();
}
