import type { IncomingMessage, ServerResponse } from 'node:http';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';

const DECISIONS_FOLDER = `${homedir()}/run-my-day-hand-tests/decisions`;
const RESULTS_FOLDER = `${homedir()}/run-my-day-hand-tests/results`;
mkdirSync(DECISIONS_FOLDER, { recursive: true });

interface Decision {
  id: string;
  title: string;
  body: string;
  options: string[];
}

export function decisionSection(): string {
  const waiting = listDecisions().filter(isWaiting);
  const rows = waiting.map(decision => {
    const link = `<a href="/decisions/${decision.id}">`;
    return `<li>${link}<b>${escapeHtml(decision.title)}</b></a></li>`;
  });
  const nothing = '<p>Nothing to decide.</p>';
  const list = rows.length ? `<ol class="index">${rows.join('\n')}</ol>` : nothing;
  return `<h1>Decisions waiting for you</h1>${list}`;
}

export function handleDecision(request: IncomingMessage, response: ServerResponse, style: string): boolean {
  const match = (request.url ?? '/').match(/^\/decisions\/([\w-]+)$/);
  if (!match || !existsSync(decisionPath(match[1]))) return false;
  const decision = readDecision(match[1]);
  if (request.method === 'POST') {
    saveAnswer(request, response, decision);
    return true;
  }
  const html = decisionPage(decision, style);
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html);
  return true;
}

function decisionPath(id: string): string {
  return `${DECISIONS_FOLDER}/${id}.md`;
}

function listDecisions(): Decision[] {
  return readdirSync(DECISIONS_FOLDER)
    .filter(name => name.endsWith('.md'))
    .map(name => readDecision(name.slice(0, -3)))
    .sort((first, second) => statSync(decisionPath(first.id)).mtimeMs - statSync(decisionPath(second.id)).mtimeMs);
}

function readDecision(id: string): Decision {
  const [firstLine, ...rest] = readFileSync(decisionPath(id), 'utf8').split('\n');
  const body = rest.join('\n').trim();
  const options = [...body.matchAll(/^- \*\*([A-Z])\./gm)].map(found => found[1]);
  return { id, title: firstLine.replace(/^#\s*/, ''), body, options };
}

function answerFiles(id: string): string[] {
  return readdirSync(RESULTS_FOLDER).filter(name => name.startsWith(`decision-${id}-`));
}

function isWaiting(decision: Decision): boolean {
  const askedAt = statSync(decisionPath(decision.id)).mtimeMs;
  return !answerFiles(decision.id).some(name => statSync(`${RESULTS_FOLDER}/${name}`).mtimeMs > askedAt);
}

function saveAnswer(request: IncomingMessage, response: ServerResponse, decision: Decision) {
  let body = '';
  request.on('data', chunk => (body += chunk));
  request.on('end', () => {
    const form = new URLSearchParams(body);
    const choice = form.get('choice') ?? '';
    const notes = (form.get('notes') ?? '').trim();
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const notesLine = notes ? `\nNotes: ${notes}\n` : '';
    const report = `# Answer: ${decision.title}\n\nChoice: ${choice || 'none'}\n${notesLine}`;
    writeFileSync(`${RESULTS_FOLDER}/decision-${decision.id}-${stamp}.md`, report);
    console.log(`RESULTS decision-${decision.id}`);
    response.writeHead(303, { Location: '/' }).end();
  });
}

function decisionPage(decision: Decision, style: string): string {
  const choices = decision.options
    .map(letter => `<label class="choice"><input type="radio" name="choice" value="${letter}"> ${letter}</label>`)
    .join('\n');
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(decision.title)}</title><style>${style}</style></head><body><main>
<p><a href="/">All hand tests</a></p>
<h1>${escapeHtml(decision.title)}</h1>
${renderMarkdown(decision.body)}
<form method="post">${choices}
<textarea name="notes" rows="4" placeholder="Your answer or notes"></textarea>
<button type="submit">Submit answer</button></form>
</main></body></html>`;
}

function renderMarkdown(text: string): string {
  return text
    .split(/\n{2,}/)
    .map(renderBlock)
    .join('\n');
}

function renderBlock(block: string): string {
  if (block.startsWith('- ')) return renderList(block);
  const listStart = block.indexOf('\n- ');
  if (listStart < 0) return `<p>${renderInline(block)}</p>`;
  return `<p>${renderInline(block.slice(0, listStart))}</p>${renderList(block.slice(listStart + 1))}`;
}

function renderList(block: string): string {
  const items = block.split(/\n(?=- )/).map(item => `<li>${renderInline(item.slice(2))}</li>`);
  return `<ul>${items.join('')}</ul>`;
}

function renderInline(text: string): string {
  return escapeHtml(text)
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/https?:\/\/[^\s<]+[^\s<.,;:)]/g, url => `<a href="${url}">${url}</a>`)
    .replace(/\n/g, '<br>');
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
