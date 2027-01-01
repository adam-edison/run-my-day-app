const PART_BYTES = 50_000;

export function toSoundParts(sound: ArrayBuffer): Uint8Array<ArrayBuffer>[] {
  const partCount = Math.ceil(sound.byteLength / PART_BYTES);
  return Array.from({ length: partCount }, (_, position) => {
    const part = sound.slice(position * PART_BYTES, (position + 1) * PART_BYTES);
    return new Uint8Array(part);
  });
}

export function fromSoundParts(parts: Uint8Array[]): ArrayBuffer {
  const bytes = parts.flatMap(part => [...part]);
  return new Uint8Array(bytes).buffer;
}
