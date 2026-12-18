const SECTION_START = '<!-- pr-screenshots:start -->';
const SECTION_END = '<!-- pr-screenshots:end -->';

interface Screenshot {
  fileName: string;
  url: string;
}

export function captionFor(fileName: string): string {
  const words = fileName
    .replace(/\.png$/i, '')
    .replace(/^\d+[-_ ]*/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function screenshotSection(screenshots: Screenshot[]): string {
  const images = screenshots.map(({ fileName, url }) => {
    const caption = captionFor(fileName);
    return `${caption}\n\n![${caption}](${url})`;
  });
  return [SECTION_START, '## Screenshots', ...images, SECTION_END].join('\n\n');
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
