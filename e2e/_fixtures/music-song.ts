import type { MusicTags } from './music-folders.domain';

const SAMPLES_PER_SECOND = 44_100;
const FLAC_INFO_LENGTH = 34;
const FLAC_INFO_BLOCK = 0;
const FLAC_TAGS_BLOCK = 4;
const LAST_BLOCK_FLAG = 0x80;

export function createSong(lengthInSeconds: number, tags: MusicTags = {}): Buffer {
  const info = createInfo(SAMPLES_PER_SECOND * lengthInSeconds);
  const tagList = createTagList(tags);
  return Buffer.concat([
    Buffer.from('fLaC'),
    createBlockHeader(FLAC_INFO_BLOCK, FLAC_INFO_LENGTH),
    info,
    createBlockHeader(FLAC_TAGS_BLOCK | LAST_BLOCK_FLAG, tagList.length),
    tagList,
  ]);
}

function createInfo(sampleCount: number): Buffer {
  const info = Buffer.alloc(FLAC_INFO_LENGTH);
  const blockSize = 4096;
  const stereo = 1 << 9;
  const sixteenBits = 15 << 4;
  info.writeUInt16BE(blockSize, 0);
  info.writeUInt16BE(blockSize, 2);
  info.writeUInt32BE(((SAMPLES_PER_SECOND << 12) | stereo | sixteenBits) >>> 0, 10);
  info.writeUInt32BE(sampleCount, 14);
  return info;
}

function createTagList(tags: MusicTags): Buffer {
  const comments = Object.entries(tags).map(([name, value]) => `${name.toUpperCase()}=${value}`);
  const count = createLength(comments.length);
  return Buffer.concat([createText('run-my-day'), count, ...comments.map(createText)]);
}

function createText(text: string): Buffer {
  const content = Buffer.from(text);
  return Buffer.concat([createLength(content.length), content]);
}

function createLength(length: number): Buffer {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32LE(length);
  return bytes;
}

function createBlockHeader(type: number, length: number): Buffer {
  const header = Buffer.alloc(4);
  header.writeUInt32BE(length);
  header.writeUInt8(type, 0);
  return header;
}
