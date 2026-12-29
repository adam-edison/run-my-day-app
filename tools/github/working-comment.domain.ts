import { removeOwnPostMarker } from './own-post.domain';

export const WORKING_COMMENT_TITLE = '# Working comment';
const PLACES = [
  ['answers'],
  ['assumptions'],
  ['plan', 'confirmed plan'],
  ['hand test'],
  ['automated steps'],
  ['build finished'],
  ['verify finished'],
  ['findings'],
];
const HEADING = /^## (.+)$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const TICKET_PART = / for #\d+.*$/;
const LAST_LIST_ITEM = /(?:^|\n)- [^\n]*(?:\n {2,}[^\n]*)*$/;

interface Section {
  heading: string;
  text: string;
}

interface WorkingComment {
  intro: string;
  sections: Section[];
}

export function readSection(comment: string, name: string): string | undefined {
  const { sections } = parseComment(comment);
  const section = sections.find(({ heading }) => isSamePlace(heading, name));
  return section === undefined ? undefined : writeSection(section);
}

export function listSectionNames(comment: string): string[] {
  return parseComment(comment).sections.map(({ heading }) => heading);
}

export function replaceSection(comment: string, name: string, text: string): string {
  const { intro, sections } = parseComment(comment);
  const section = toSection(name, text);
  const before = sections.find(({ heading }) => isSamePlace(heading, name));

  if (before === undefined) {
    return writeComment({ intro, sections: insertInOrder(sections, section) });
  }

  const changed = sections.map(listed => (listed === before ? section : listed));
  return writeComment({ intro, sections: changed });
}

export function addToSection(comment: string, name: string, text: string): string {
  const { sections } = parseComment(comment);
  const before = sections.find(({ heading }) => isSamePlace(heading, name));

  if (before === undefined) {
    return replaceSection(comment, name, text);
  }

  const added = toSection(name, text).text;
  const continuesList = added.startsWith('- ') && LAST_LIST_ITEM.test(before.text);
  const joined = [before.text, added].join(continuesList ? '\n' : '\n\n');
  return replaceSection(comment, before.heading, joined);
}

export function findExtraHeading(name: string, text: string): string | undefined {
  const section = toSection(name, text);
  return listSectionNames(section.text)[0];
}

function parseComment(comment: string): WorkingComment {
  const lines = removeOwnPostMarker(comment).replaceAll('\r\n', '\n').split('\n');
  const intro: string[] = [];
  const sections: { heading: string; lines: string[] }[] = [];
  let openFence: string | undefined;

  for (const line of lines) {
    const heading = openFence === undefined ? HEADING.exec(line)?.[1] : undefined;
    openFence = readOpenFence(line, openFence);

    if (heading === undefined) {
      (sections.at(-1)?.lines ?? intro).push(line);
    } else {
      sections.push({ heading: heading.trim(), lines: [] });
    }
  }

  return {
    intro: intro.join('\n').trim(),
    sections: sections.map(section => ({
      heading: section.heading,
      text: section.lines.join('\n').trim(),
    })),
  };
}

function readOpenFence(line: string, openFence: string | undefined): string | undefined {
  const fence = FENCE.exec(line)?.[1];

  if (fence === undefined) {
    return openFence;
  }

  if (openFence === undefined) {
    return fence;
  }

  const isClosing = fence.startsWith(openFence) && line.trim() === fence;
  return isClosing ? undefined : openFence;
}

function toSection(name: string, text: string): Section {
  const [firstLine = '', ...otherLines] = text.trim().split('\n');
  const ownHeading = HEADING.exec(firstLine)?.[1]?.trim();

  if (ownHeading === undefined || !isSamePlace(ownHeading, name)) {
    return { heading: name, text: text.trim() };
  }

  const heading = toName(ownHeading) === toName(name) ? ownHeading : name;
  return { heading, text: otherLines.join('\n').trim() };
}

function insertInOrder(sections: Section[], section: Section): Section[] {
  const place = findPlace(section.heading);
  const index = sections.findIndex(({ heading }) => place !== -1 && findPlace(heading) > place);
  const end = index === -1 ? sections.length : index;
  return [...sections.slice(0, end), section, ...sections.slice(end)];
}

function writeComment({ intro, sections }: WorkingComment): string {
  const start = intro === '' ? WORKING_COMMENT_TITLE : intro;
  return [start, ...sections.map(writeSection)].join('\n\n');
}

function writeSection({ heading, text }: Section): string {
  return text === '' ? `## ${heading}` : `## ${heading}\n\n${text}`;
}

function isSamePlace(heading: string, name: string): boolean {
  const place = findPlace(name);
  return place === -1 ? toName(heading) === toName(name) : findPlace(heading) === place;
}

function findPlace(heading: string): number {
  const name = toName(heading);
  return PLACES.findIndex(names => names.includes(name));
}

function toName(heading: string): string {
  return heading.replace(TICKET_PART, '').trim().toLowerCase();
}
