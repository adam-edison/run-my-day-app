const FENCE = /^\s*```[^`]*$/;
const TABLE_ROW = /^\s*\|/;
const HEADING = /^#{1,6}\s+(.*)$/;
const BULLET = /^\s*[-*]\s+(.*)$/;
const NUMBERED = /^\s*(\d+)[.)]\s+(.*)$/;
const QUOTE = /^>\s?(.*)$/;
const INLINE =
  /!\[([^\]]*)\]\(([^\s)]+)\)|`([^`]+)`|\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>]*[^\s<>.,;:!?)"'*\]])/g;

export type MessageBlock =
  | { kind: 'paragraph' | 'heading' | 'quote' | 'code'; text: string }
  | { kind: 'bullets'; items: string[] }
  | { kind: 'numbers'; items: string[]; start: number };

export type MessagePart =
  | { kind: 'text' | 'code' | 'bold'; text: string }
  | { kind: 'link' | 'picture'; text: string; address: string };

export function readMessageBlocks(text: string): MessageBlock[] {
  const blocks: MessageBlock[] = [];
  let isInCode = false;
  let isNewBlock = true;

  text.split('\n').forEach(line => {
    if (FENCE.test(line)) {
      isInCode = !isInCode;
      isNewBlock = true;
      return;
    }

    if (isInCode) {
      addLine(blocks, { kind: 'code', text: line }, isNewBlock);
      isNewBlock = false;
      return;
    }

    if (line.trim() === '') {
      isNewBlock = true;
      return;
    }

    const block = readLine(line);
    const before = blocks.at(-1);

    if (
      block.kind === 'paragraph' &&
      /^\s/.test(line) &&
      before !== undefined &&
      'items' in before
    ) {
      before.items.push(`${before.items.pop() ?? ''}\n${line.trim()}`);
    } else {
      addLine(blocks, block, isNewBlock);
    }

    isNewBlock = false;
  });

  return blocks;
}

export function readMessageParts(text: string): MessagePart[] {
  const parts: MessagePart[] = [];
  let end = 0;

  for (const match of text.matchAll(INLINE)) {
    const [whole, caption, picture, code, bold, linkText, linkAddress, address] = match;
    parts.push({ kind: 'text', text: text.slice(end, match.index) });
    end = match.index + whole.length;

    if (caption !== undefined && picture !== undefined) {
      parts.push({ kind: 'picture', text: caption || 'Picture', address: picture });
    } else if (code !== undefined) {
      parts.push({ kind: 'code', text: code });
    } else if (bold !== undefined) {
      parts.push({ kind: 'bold', text: bold });
    } else {
      const target = linkAddress ?? address ?? '';
      parts.push({ kind: 'link', text: linkText ?? target, address: target });
    }
  }

  parts.push({ kind: 'text', text: text.slice(end) });
  return parts.filter(part => part.text !== '');
}

function readLine(line: string): MessageBlock {
  const [, heading] = HEADING.exec(line) ?? [];
  const [, bullet] = BULLET.exec(line) ?? [];
  const [, number, numbered] = NUMBERED.exec(line) ?? [];
  const [, quote] = QUOTE.exec(line) ?? [];

  if (heading !== undefined) {
    return { kind: 'heading', text: heading };
  }

  if (bullet !== undefined) {
    return { kind: 'bullets', items: [bullet] };
  }

  if (numbered !== undefined) {
    return { kind: 'numbers', items: [numbered], start: Number(number) };
  }

  if (quote !== undefined) {
    return { kind: 'quote', text: quote };
  }

  return { kind: TABLE_ROW.test(line) ? 'code' : 'paragraph', text: line };
}

function addLine(blocks: MessageBlock[], line: MessageBlock, isNewBlock: boolean): void {
  const before = isNewBlock ? undefined : blocks.at(-1);

  if (before === undefined || before.kind !== line.kind || before.kind === 'heading') {
    blocks.push(line);
  } else if ('items' in before && 'items' in line) {
    before.items.push(...line.items);
  } else if ('text' in before && 'text' in line) {
    before.text += `\n${line.text}`;
  }
}
