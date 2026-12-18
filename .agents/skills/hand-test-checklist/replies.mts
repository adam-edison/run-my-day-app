import type { IncomingMessage, ServerResponse } from 'node:http';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { escapeHtml, renderMarkdown } from './markdown.mts';

const REPLIES_FOLDER = `${homedir()}/run-my-day-hand-tests/replies`;
const READ_FOLDER = `${REPLIES_FOLDER}/read`;
mkdirSync(READ_FOLDER, { recursive: true });

interface Reply {
  id: string;
  title: string;
  body: string;
  writtenAt: number;
}

export function repliesSection(folder = REPLIES_FOLDER): string {
  const rows = listReplies(folder).map(reply => {
    const button =
      `<form method="post" action="/replies/${reply.id}">` +
      '<button type="submit">Mark read</button></form>';
    return `<li><b>${escapeHtml(reply.title)}</b>${renderMarkdown(reply.body)}${button}</li>`;
  });
  return rows.length ? `<h1>Replies</h1><ol class="index">${rows.join('\n')}</ol>` : '';
}

export function handleReply(request: IncomingMessage, response: ServerResponse, folder = REPLIES_FOLDER): boolean {
  const match = (request.url ?? '/').match(/^\/replies\/([\w-]+)$/);
  if (request.method !== 'POST' || !match || !existsSync(`${folder}/${match[1]}.md`)) return false;
  mkdirSync(`${folder}/read`, { recursive: true });
  renameSync(`${folder}/${match[1]}.md`, `${folder}/read/${match[1]}.md`);
  console.log(`REPLY READ ${match[1]}`);
  response.writeHead(303, { Location: '/' }).end();
  return true;
}

function listReplies(folder: string): Reply[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter(name => name.endsWith('.md'))
    .map(name => readReply(folder, name.slice(0, -3)))
    .sort((first, second) => second.writtenAt - first.writtenAt);
}

function readReply(folder: string, id: string): Reply {
  const path = `${folder}/${id}.md`;
  const [firstLine, ...rest] = readFileSync(path, 'utf8').split('\n');
  const title = (firstLine ?? '').replace(/^#\s*/, '');
  return { id, title, body: rest.join('\n').trim(), writtenAt: statSync(path).mtimeMs };
}

