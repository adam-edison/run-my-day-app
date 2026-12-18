import { IMAGE_PATH_PREFIX, type ImageSignature, type ImageType } from './task-image.domain';

const imageSignatures: ImageSignature[] = [
  { type: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { type: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
];

const imagePathPattern = /^\/api\/images\/[0-9a-f-]{36}$/i;

export function hasImageSignature(bytes: Uint8Array): boolean {
  return imageSignatures.some(signature => hasSignatureAtStart(bytes, signature));
}

export function toImageType(bytes: Uint8Array): ImageType {
  const signature = imageSignatures.find(known => hasSignatureAtStart(bytes, known));

  if (signature === undefined) {
    throw new Error('The file is not a JPEG or PNG image.');
  }

  return signature.type;
}

export function toImagePath(id: string): string {
  return `${IMAGE_PATH_PREFIX}${id}`;
}

export function isImagePath(path: string): boolean {
  return imagePathPattern.test(path);
}

export function toImageMarkdown(fileName: string, id: string): string {
  const altText = fileName.replace(/\.[^.]*$/, '').replace(/[[\]\\]/g, '');
  return `![${altText}](${toImagePath(id)})`;
}

export function insertImageMarkdown(text: string, markdown: string, cursor: number | null): string {
  const position = cursor ?? text.length;
  const before = text.slice(0, position);
  const after = text.slice(position);
  const opening = toBlankLine(before, /\n*$/);
  const closing = toBlankLine(after, /^\n*/);
  return `${before}${opening}${markdown}${closing}${after}`;
}

function hasSignatureAtStart(bytes: Uint8Array, signature: ImageSignature): boolean {
  return signature.bytes.every((byte, index) => bytes[index] === byte);
}

function toBlankLine(neighbor: string, edgeLineBreaks: RegExp): string {
  if (neighbor === '') {
    return '';
  }

  const lineBreakCount = edgeLineBreaks.exec(neighbor)?.[0].length ?? 0;
  const missingCount = Math.max(0, 2 - lineBreakCount);
  return '\n'.repeat(missingCount);
}
