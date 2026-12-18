import { describe, expect, it } from 'vitest';

import {
  hasImageSignature,
  insertImageMarkdown,
  isImagePath,
  toImageMarkdown,
  toImageType,
} from '../../src/task-image/task-image';

const imageId = '0b6d2f8e-4a1c-4c2e-9f61-3d8a2b7c9e10';
const imageMarkdown = `![bike-light](/api/images/${imageId})`;

describe('task images', () => {
  describe('detecting the image type from its first bytes', () => {
    it('finds a JPEG', () => {
      const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]);

      expect(toImageType(bytes)).toBe('image/jpeg');
    });

    it('finds a PNG', () => {
      const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);

      expect(toImageType(bytes)).toBe('image/png');
    });

    it('refuses a GIF named like a JPEG', () => {
      const bytes = new TextEncoder().encode('GIF89a');

      expect(hasImageSignature(bytes)).toBe(false);
      expect(() => toImageType(bytes)).toThrow('The file is not a JPEG or PNG image.');
    });

    it('refuses an empty file', () => {
      expect(hasImageSignature(new Uint8Array())).toBe(false);
    });
  });

  describe('writing the Markdown of an image', () => {
    it('uses the file name without its extension as the text', () => {
      expect(toImageMarkdown('bike-light.jpg', imageId)).toBe(
        `![bike-light](/api/images/${imageId})`
      );
    });

    it('drops brackets that would end the text early', () => {
      expect(toImageMarkdown('photo [1].png', imageId)).toBe(`![photo 1](/api/images/${imageId})`);
    });
  });

  describe('inserting the Markdown into a text', () => {
    it('puts it alone in an empty text', () => {
      expect(insertImageMarkdown('', imageMarkdown, null)).toBe(imageMarkdown);
    });

    it('puts it at the end, after a blank line, when no cursor is given', () => {
      expect(insertImageMarkdown('The front light flickers.', imageMarkdown, null)).toBe(
        `The front light flickers.\n\n${imageMarkdown}`
      );
    });

    it('puts it at the cursor, with a blank line on each side', () => {
      const text = 'The front light flickers.\nCheck the battery first.';
      const cursor = 'The front light flickers.\n'.length;

      expect(insertImageMarkdown(text, imageMarkdown, cursor)).toBe(
        `The front light flickers.\n\n${imageMarkdown}\n\nCheck the battery first.`
      );
    });

    it('adds no extra line breaks where blank lines already are', () => {
      const text = 'First.\n\n\n\nSecond.';
      const cursor = 'First.\n\n'.length;

      expect(insertImageMarkdown(text, imageMarkdown, cursor)).toBe(
        `First.\n\n${imageMarkdown}\n\nSecond.`
      );
    });
  });

  describe('recognizing an image address of this app', () => {
    it('accepts an image path with an ID', () => {
      expect(isImagePath(`/api/images/${imageId}`)).toBe(true);
    });

    it('refuses an outside address', () => {
      expect(isImagePath('https://example.com/x.jpg')).toBe(false);
    });
  });
});
