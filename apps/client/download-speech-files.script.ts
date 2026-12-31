import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

interface SpeechFile {
  path: string;
  address: string;
  sha256: string;
  bytes: number;
  replacements?: { from: string; to: string }[];
}

const speechFolder = resolve(import.meta.dirname, 'public/speech');
const listPath = resolve(import.meta.dirname, 'src/announcement/speech-files.json');
const listText = await readFile(listPath, 'utf8');
const { files }: { files: SpeechFile[] } = JSON.parse(listText);
await Promise.all(files.map(downloadFile));

async function downloadFile({ bytes: _bytes, ...file }: SpeechFile): Promise<void> {
  const target = resolve(speechFolder, file.path);
  const receiptPath = `${target}.receipt`;
  const receipt = JSON.stringify(file);

  if (existsSync(target) && (await readReceipt(receiptPath)) === receipt) {
    return;
  }

  const bytes = await requestBytes(file);
  const content = withReplacements(bytes, file);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(`${target}.part`, content);
  await rename(`${target}.part`, target);
  await writeFile(receiptPath, receipt);
}

async function readReceipt(receiptPath: string): Promise<string> {
  return existsSync(receiptPath) ? readFile(receiptPath, 'utf8') : '';
}

async function requestBytes({
  address,
  sha256,
}: Pick<SpeechFile, 'address' | 'sha256'>): Promise<Buffer> {
  const response = await fetch(address);

  if (!response.ok) {
    throw new Error(`${address} answered with status ${response.status}`);
  }

  const body = await response.arrayBuffer();
  const bytes = Buffer.from(body);
  const hash = createHash('sha256').update(bytes).digest('hex');

  if (hash !== sha256) {
    throw new Error(`${address} has the hash ${hash} instead of ${sha256}`);
  }

  return bytes;
}

function withReplacements(
  bytes: Buffer,
  { address, replacements = [] }: Pick<SpeechFile, 'address' | 'replacements'>
): Buffer {
  if (replacements.length === 0) {
    return bytes;
  }

  let text = bytes.toString('utf8');

  for (const { from, to } of replacements) {
    if (!text.includes(from)) {
      throw new Error(`${address} no longer contains ${from}`);
    }

    text = text.replaceAll(from, to);
  }

  return Buffer.from(text);
}
