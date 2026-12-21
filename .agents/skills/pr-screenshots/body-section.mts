import { basename } from 'node:path';

const SECTION_START = '<!-- pr-screenshots:start -->';
const SECTION_END = '<!-- pr-screenshots:end -->';

export function captionFor(fileName: string): string {
  const words = fileName
    .replace(/\.png$/i, '')
    .replace(/^\d+[-_ ]*/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function screenshotSection(paths: string[]): string {
  const images = paths.map(path => {
    const caption = captionFor(basename(path));
    return `${caption}\n\n![${caption}](${path})`;
  });
  return [SECTION_START, '## Screenshots', ...images, SECTION_END].join('\n\n');
}

export function screenshotAddresses(body: string): string[] {
  const start = body.indexOf(SECTION_START);
  const end = body.indexOf(SECTION_END, start);
  if (start === -1 || end === -1) {
    return [];
  }
  const images = body.slice(start, end).matchAll(/!\[[^\]]*\]\((https:[^)\s]+)\)/g);
  return Array.from(images, ([, address = '']) => address);
}

export function withSection(body: string, section: string): string {
  const start = body.indexOf(SECTION_START);
  const end = body.indexOf(SECTION_END, start);
  if (start === -1 || end === -1) {
    const before = body.trimEnd();
    return before ? `${before}\n\n${section}\n` : `${section}\n`;
  }
  return body.slice(0, start) + section + body.slice(end + SECTION_END.length);
}
