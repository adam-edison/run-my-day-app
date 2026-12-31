import type { SpeechFile } from '@run-my-day/core/speech-preparation';

import type { SpeechLibraryInterface } from '../announcement.domain';
import speechFiles from '../speech-files.json';

const CACHE_NAME = 'run-my-day-announcements';
const LENGTH_HEADER = 'X-Speech-Milliseconds';
const LOUDNESS = 'loud';
const VOICE_PATH = `/announcements/${speechFiles.modelFolder}/${speechFiles.voice}/${LOUDNESS}`;

export class SpeechLibraryClient implements SpeechLibraryInterface {
  async readLengths(): Promise<Map<string, number>> {
    const cache = await caches.open(CACHE_NAME);
    const requests = await cache.keys();
    const reads = requests.map(request => readLength(cache, request));
    const lengths = await Promise.all(reads);
    const knownLengths = lengths.flat();
    return new Map(knownLengths);
  }

  async read(text: string): Promise<ArrayBuffer | null> {
    const cache = await caches.open(CACHE_NAME);
    const address = toAddress(text);
    const file = await cache.match(address);
    return file === undefined ? null : file.arrayBuffer();
  }

  async save(text: string, { bytes, milliseconds }: SpeechFile): Promise<void> {
    const cache = await caches.open(CACHE_NAME);
    const address = toAddress(text);
    const headers = { 'Content-Type': 'audio/wav', [LENGTH_HEADER]: String(milliseconds) };
    await cache.put(address, new Response(bytes, { headers }));
  }

  async remove(texts: string[]): Promise<void> {
    const cache = await caches.open(CACHE_NAME);
    const removals = texts.map(toAddress).map(address => cache.delete(address));
    await Promise.all(removals);
  }
}

function toAddress(text: string): string {
  const query = new URLSearchParams({ text });
  return `${VOICE_PATH}?${query}`;
}

async function readLength(cache: Cache, request: Request): Promise<[string, number][]> {
  const { pathname, searchParams } = new URL(request.url);
  const file = await cache.match(request);

  if (pathname !== VOICE_PATH || file === undefined) {
    await cache.delete(request);
    return [];
  }

  const text = searchParams.get('text') ?? '';
  const milliseconds = file.headers.get(LENGTH_HEADER);
  return [[text, Number(milliseconds)]];
}
