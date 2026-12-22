import { readFile } from 'node:fs/promises';

export async function readAudioFile(name: string): Promise<File> {
  const url = new URL(`./audio/${name}`, import.meta.url);
  const content = await readFile(url);
  return new File([new Uint8Array(content)], name);
}
