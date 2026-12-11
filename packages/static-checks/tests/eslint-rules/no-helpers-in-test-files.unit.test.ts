import { describe, expect, it } from 'vitest';

import { createLocalRuleMessageLister } from '../_fixtures/lint-results';

const HELPER_MESSAGE =
  'Move the helper into a fixture file. ' +
  'A test file contains only imports, constants, hooks, and describe blocks.';

const listHelperMessages = createLocalRuleMessageLister('no-helpers-in-test-files');

describe('local/no-helpers-in-test-files', () => {
  describe('when a test file declares a helper at the top level', () => {
    it('reports each helper declaration', () => {
      const codes = [
        'function createTask() {}\n',
        'async function readTask() {}\n',
        'export function createTask() {}\n',
        'class FakeTaskRepository {}\n',
        'interface TaskInput { title: string }\n',
        'type TaskInput = { title: string };\n',
        'const createTask = () => ({});\n',
        'const readTask = async function () {};\n',
        'export const createTask = () => ({});\n',
        'export default function createTask() {}\n',
        'export default class FakeTaskRepository {}\n',
        'export default () => ({});\n',
      ];

      for (const code of codes) {
        const messages = listHelperMessages(code);

        expect.soft(messages, code).toEqual([HELPER_MESSAGE]);
      }
    });
  });

  describe('when a test file declares constants and hooks', () => {
    it('reports nothing', () => {
      const codes = [
        "const TITLE = 'Buy milk';\n",
        'const task = { title: TITLE };\n',
        'const listMessages = createMessageLister(config);\n',
        'let server;\n',
        'beforeEach(() => {});\n',
        "describe('when the list is empty', () => { it('shows nothing', () => {}); });\n",
      ];

      for (const code of codes) {
        const messages = listHelperMessages(code);

        expect.soft(messages, code).toEqual([]);
      }
    });
  });

  describe('when a function is inside a test', () => {
    it('reports nothing', () => {
      const code = "it('runs', () => { const run = () => start(); run(); });\n";

      const messages = listHelperMessages(code);
      expect(messages).toEqual([]);
    });
  });
});
