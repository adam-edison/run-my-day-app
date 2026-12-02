import type { redactOptions } from 'pino';

const secretFieldNames = [
  'authorization',
  'cookie',
  'password',
  'token',
  'sessionToken',
  'accessToken',
  'refreshToken',
  'idToken',
];

const headerPaths = [
  'request.headers.authorization',
  'request.headers.cookie',
  'response.headers["set-cookie"]',
];

const fieldPaths = secretFieldNames.flatMap(toFieldPaths);

export const logRedaction: redactOptions = {
  paths: [...headerPaths, ...fieldPaths],
  remove: true,
};

function toFieldPaths(fieldName: string): string[] {
  return [fieldName, `*.${fieldName}`];
}
