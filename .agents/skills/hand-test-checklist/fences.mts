export type LineKind = 'text' | 'open' | 'code' | 'close';

export function lineKinds(lines: string[]): LineKind[] {
  let marker = '';
  return lines.map(line => {
    const fence = line.match(/^\s*(`{3,})/)?.[1];
    if (!marker && fence) {
      marker = fence;
      return 'open';
    }
    if (marker && fence && fence.length >= marker.length && line.trim() === fence) {
      marker = '';
      return 'close';
    }
    return marker ? 'code' : 'text';
  });
}

export function splitCases(text: string): string[] {
  const lines = text.split('\n');
  const kinds = lineKinds(lines);
  const blocks: string[][] = [[]];
  lines.forEach((line, index) => {
    if (kinds[index] === 'text' && line.startsWith('## ')) blocks.push([line.slice(3)]);
    else blocks[blocks.length - 1].push(line);
  });
  return blocks.map(block => block.join('\n'));
}
