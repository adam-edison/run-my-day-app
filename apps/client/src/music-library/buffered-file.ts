import type { ByteRange, FilePart } from './music-library.domain';

const START_BYTES = 256 * 1024;
const END_BYTES = 16 * 1024;

export function toBufferedFile(file: Blob): Blob {
  const parts: FilePart[] = [];
  const buffered = {
    size: file.size,
    type: file.type,
    slice: (from: number, to: number) => ({
      arrayBuffer: () => readBytes(file, parts, { from, to }),
    }),
  };
  return buffered as unknown as Blob;
}

async function readBytes(
  file: Blob,
  parts: FilePart[],
  { from, to }: ByteRange
): Promise<ArrayBuffer> {
  const known = parts.find(({ start, end }) => from >= start && to <= end);

  if (known !== undefined) {
    return known.bytes.slice(from - known.start, to - known.start);
  }

  const endPartStart = Math.max(0, file.size - END_BYTES);
  const start = Math.min(from, endPartStart);
  const wantedEnd = Math.max(to, start + START_BYTES);
  const end = Math.min(file.size, wantedEnd);
  const bytes = await file.slice(start, end).arrayBuffer();
  parts.push({ start, end, bytes });
  return bytes.slice(from - start, to - start);
}
