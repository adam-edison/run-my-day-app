import { type Block, type BlockNameRefusal, type NamedBlock, sleepBlock } from './block.domain';

export function toBlockNameKey(name: string): string {
  return name.normalize('NFC').trim().toLowerCase();
}

export function isSleepTitle(title: string): boolean {
  return toBlockNameKey(title) === toBlockNameKey(sleepBlock.name);
}

export function findBlocksOfTitle<Named extends Pick<Block, 'name' | 'isArchived'>>(
  blocks: Named[],
  title: string
): Named[] {
  const key = toBlockNameKey(title);
  return blocks.filter(block => !block.isArchived && toBlockNameKey(block.name) === key);
}

export function findNameRefusals(blocks: Block[], { id, name }: NamedBlock): BlockNameRefusal[] {
  if (isSleepTitle(name)) {
    return [{ rejection: 'nameTaken', takenName: sleepBlock.name }];
  }

  const others = blocks.filter(block => block.id !== id);
  const taken = findBlocksOfTitle(others, name);
  return taken.map(block => ({ rejection: 'nameTaken', takenName: block.name }));
}

export function toNameTakenMessage(takenName: string): string {
  return `You already have a block named ${takenName}.`;
}
