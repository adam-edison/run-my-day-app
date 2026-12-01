import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { localPlugin } from '../../src/eslint-rules/local-plugin';

const linter = new Linter();

function listWithoutTypeNameMessages(code: string): string[] {
  const config: Linter.Config = {
    languageOptions: { parser: tseslint.parser },
    plugins: { local: localPlugin },
    rules: { 'local/no-without-type-names': 'error' },
  };
  const messages = linter.verify(code, config);
  return messages.map(message => message.message);
}

describe('local/no-without-type-names', () => {
  describe('when a type name contains Without as a word', () => {
    it('reports each type name', () => {
      const message =
        'Use the noun for what the type is, such as ScannedFile instead of FileWithoutReadAt.';
      const codes = [
        'interface FileWithoutReadAt {}\n',
        'type NewFileRecordWithoutReadAt = { path: string };\n',
        'class WithoutSessionApp {}\n',
        'enum FileWithout { Tags }\n',
        'type TrackWithout2Tags = string[];\n',
      ];

      for (const code of codes) {
        const messages = listWithoutTypeNameMessages(code);
        expect.soft(messages, code).toEqual([message]);
      }
    });
  });

  describe('when an exported type name contains Without', () => {
    it('reports each type name', () => {
      const message =
        'Use the noun for what the type is, such as ScannedFile instead of FileWithoutReadAt.';
      const codes = [
        'export interface FileWithoutReadAt {}\n',
        'export type TrackWithoutTags = string[];\n',
        'export default class PlayerWithoutQueue {}\n',
        'export enum FileWithoutTags { Tags }\n',
      ];

      for (const code of codes) {
        const messages = listWithoutTypeNameMessages(code);
        expect.soft(messages, code).toEqual([message]);
      }
    });
  });

  describe('when Without is part of a longer word', () => {
    it('reports nothing', () => {
      const codes = ['interface Withouts {}\n', 'type Withoutside = string;\n'];

      for (const code of codes) {
        const messages = listWithoutTypeNameMessages(code);
        expect.soft(messages, code).toEqual([]);
      }
    });
  });

  describe('when Without appears outside a type declaration', () => {
    it('reports nothing', () => {
      const codes = [
        'function parseWithoutSecret() {}\n',
        'const createAppWithoutSession = () => 1;\n',
        "import type { FileWithoutReadAt } from 'library';\n",
      ];

      for (const code of codes) {
        const messages = listWithoutTypeNameMessages(code);
        expect.soft(messages, code).toEqual([]);
      }
    });
  });

  describe('when a type declaration refers to a type name with Without', () => {
    it('reports nothing', () => {
      const codes = [
        'class SongPlayer extends PlayerWithoutQueue {}\n',
        'interface Song extends TrackWithoutTags {}\n',
        'type Song = TrackWithoutTags & { title: string };\n',
      ];

      for (const code of codes) {
        const messages = listWithoutTypeNameMessages(code);
        expect.soft(messages, code).toEqual([]);
      }
    });
  });
});
