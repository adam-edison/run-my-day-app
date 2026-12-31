import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import ts from 'typescript';

import type { PageAnswer } from './page-request';

const BROWSER_FOLDER = resolve(import.meta.dirname, 'browser');
const FONT_FOLDER = resolve(import.meta.dirname, '../../../node_modules/@expo-google-fonts/outfit');
const HTML = 'text/html; charset=utf-8';
const SCRIPT = 'text/javascript; charset=utf-8';
const FONT = 'font/ttf';
const BROWSER_SCRIPTS = [
  'page',
  'list-view',
  'pull-request-row',
  'question-view',
  'question-links',
  'question-body',
  'assumption-boxes',
  'answer-draft',
  'answer-view',
  'message-pictures',
  'message-view',
  'test-view',
  'case-view',
  'entries',
  'elements',
  'times',
];

const DOMAIN_SCRIPTS = [
  'hand-test.domain',
  'message-text.domain',
  'assumption-notes.domain',
  'quick-answer.domain',
];

const PAGE_FILES = new Map([
  ...DOMAIN_SCRIPTS.map(
    name => [`/${name}`, { path: join(import.meta.dirname, `${name}.ts`), type: SCRIPT }] as const
  ),
  ['/', { path: join(BROWSER_FOLDER, 'index.html'), type: HTML }],
  ['/page.css', { path: join(BROWSER_FOLDER, 'page.css'), type: 'text/css; charset=utf-8' }],
  ...BROWSER_SCRIPTS.map(
    name => [`/${name}`, { path: join(BROWSER_FOLDER, `${name}.ts`), type: SCRIPT }] as const
  ),
  ...['400Regular', '500Medium', '600SemiBold'].map(
    name =>
      [
        `/fonts/${name}.ttf`,
        { path: join(FONT_FOLDER, name, `Outfit_${name}.ttf`), type: FONT },
      ] as const
  ),
]);

export async function readPageFile(path: string): Promise<PageAnswer | undefined> {
  const file = PAGE_FILES.get(path);

  if (file === undefined) {
    return undefined;
  }

  const content = await readFile(file.path);
  const isScript = file.type === SCRIPT;
  return { status: 200, type: file.type, content: isScript ? toJavaScript(content) : content };
}

function toJavaScript(content: Buffer): string {
  const compilerOptions = { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext };
  return ts.transpileModule(content.toString('utf8'), { compilerOptions }).outputText;
}
