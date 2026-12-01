import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { localPlugin } from '../../src/eslint-rules/local-plugin';

const linter = new Linter();

function listRecordOrRowMessages(code: string): string[] {
  const config: Linter.Config = {
    languageOptions: { parser: tseslint.parser },
    plugins: { local: localPlugin },
    rules: { 'local/no-record-or-row-type-names': 'error' },
  };
  const messages = linter.verify(code, config);
  return messages.map(message => message.message);
}

describe('local/no-record-or-row-type-names', () => {
  describe('when a type name contains Record or Row as a word', () => {
    it('reports each type name', () => {
      const message =
        'Use the domain noun in the type name, such as User instead of UserRecord or UserRow.';
      const codes = [
        'interface FileRecord {}\n',
        'type UserSettingRow = { key: string };\n',
        'class FileRecordRepository {}\n',
        'type NewFileRecordRow = { path: string };\n',
        'interface RowProps {}\n',
        'enum RowKind { Header }\n',
        'type FileRecords = string[];\n',
        'interface UserSettingRows {}\n',
        'interface MusicTrackRowsInput {}\n',
        'interface Row2Props {}\n',
      ];

      for (const code of codes) {
        const messages = listRecordOrRowMessages(code);
        expect.soft(messages, code).toEqual([message]);
      }
    });
  });

  describe('when Record or Row is part of a longer word', () => {
    it('reports nothing', () => {
      const codes = [
        'interface Recorder {}\n',
        'interface Rowing {}\n',
        'interface ArrowKey {}\n',
        'class Throwable {}\n',
      ];

      for (const code of codes) {
        const messages = listRecordOrRowMessages(code);
        expect.soft(messages, code).toEqual([]);
      }
    });
  });

  describe('when Record or Row appears outside a type declaration', () => {
    it('reports nothing', () => {
      const codes = [
        'type Settings = Record<string, string>;\n',
        'const fileRecord = 1;\n',
        "import type { UserRow } from 'library';\n",
      ];

      for (const code of codes) {
        const messages = listRecordOrRowMessages(code);
        expect.soft(messages, code).toEqual([]);
      }
    });
  });

  describe('when a type declaration extends a type with Record or Row', () => {
    it('reports nothing', () => {
      const codes = [
        'class SongTable extends BaseRow {}\n',
        'interface Song extends LibraryRecord {}\n',
        'type Song = LibraryRecord & { title: string };\n',
      ];

      for (const code of codes) {
        const messages = listRecordOrRowMessages(code);
        expect.soft(messages, code).toEqual([]);
      }
    });
  });
});
