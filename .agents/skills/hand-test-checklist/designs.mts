import type { IncomingMessage, ServerResponse } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { extname, resolve, sep } from 'node:path';

const REPOSITORIES_FOLDER = `${homedir()}/repositories`;

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

export function designFilePath(repositoriesFolder: string, urlPath: string): string | undefined {
  const match = urlPath.match(/^\/design\/([^/]+)\/(.+)$/);
  if (!match?.[1] || !match[2]) return undefined;
  const worktree = decodeURIComponent(match[1]);
  const filePath = decodeURIComponent(match[2]);
  if (!worktree.startsWith('run-my-day-app') || worktree.includes(sep)) return undefined;
  const designFolder = resolve(repositoriesFolder, worktree, 'docs/design');
  const path = resolve(designFolder, filePath);
  return path.startsWith(`${designFolder}${sep}`) ? path : undefined;
}

function contentType(path: string): string | undefined {
  return CONTENT_TYPES[extname(path).toLowerCase()];
}

export function handleDesign(request: IncomingMessage, response: ServerResponse): boolean {
  if (request.method !== 'GET') return false;
  const urlPath = new URL(request.url ?? '/', 'http://localhost').pathname;
  if (!urlPath.startsWith('/design/')) return false;
  const path = safeDesignFilePath(urlPath);
  const type = path && contentType(path);
  if (!path || !type || !existsSync(path) || !statSync(path).isFile()) {
    response.writeHead(404).end('Not found');
    return true;
  }
  response.writeHead(200, { 'Content-Type': type }).end(readFileSync(path));
  return true;
}

function safeDesignFilePath(urlPath: string): string | undefined {
  try {
    return designFilePath(REPOSITORIES_FOLDER, urlPath);
  } catch {
    return undefined;
  }
}
