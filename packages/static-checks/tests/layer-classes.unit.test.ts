import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { localPlugin } from '../src/eslint-rules/local-plugin';
import { layerClassConfigs } from '../src/layer-classes';

const linter = new Linter({ cwd: '/repo' });

interface RuleMessage {
  ruleId: string | null;
  message: string;
}

function listLayerClassMessages(code: string, filePath: string): RuleMessage[] {
  const configs: Linter.Config[] = [
    {
      files: ['**/*.ts'],
      languageOptions: { parser: tseslint.parser },
      plugins: { '@typescript-eslint': tseslint.plugin, local: localPlugin },
    },
    ...layerClassConfigs,
  ];
  const messages = linter.verify(code, configs, `/repo/${filePath}`);
  return messages.map(({ ruleId, message }) => ({ ruleId, message }));
}

describe('layerClassConfigs', () => {
  describe('when each kind of layer file has two classes', () => {
    it('reports the class count in each file', () => {
      const codeByFilePath = {
        'apps/server/src/health/health.service.ts': 'class AService {}\nclass BService {}\n',
        'apps/server/src/health/health.controller.ts':
          'class AController {}\nclass BController {}\n',
        'apps/server/src/health/health.repository.ts':
          'class ARepository {}\nclass BRepository {}\n',
        'apps/server/src/api/bad-request.middleware.ts':
          'class AMiddleware {}\nclass BMiddleware {}\n',
        'apps/server/src/api/api.router.ts': 'class ARouter {}\nclass BRouter {}\n',
        'apps/server/src/database/database.client.ts': 'class AClient {}\nclass BClient {}\n',
      };

      for (const [filePath, code] of Object.entries(codeByFilePath)) {
        const messages = listLayerClassMessages(code, filePath);
        const classCountMessage = {
          ruleId: 'max-classes-per-file',
          message: 'File has too many classes (2). Maximum allowed is 1.',
        };
        expect.soft(messages, filePath).toEqual([classCountMessage]);
      }
    });
  });

  describe('when a service file class lacks the Service suffix', () => {
    it('reports the class name', () => {
      const code = 'export class AudioFolderScan {}\n';
      const filePath = 'apps/server/src/library-scan/audio-folder-scan.service.ts';
      const messages = listLayerClassMessages(code, filePath);
      expect(messages).toEqual([
        {
          ruleId: '@typescript-eslint/naming-convention',
          message: 'Class name `AudioFolderScan` must have one of the following suffixes: Service',
        },
      ]);
    });
  });

  describe('when a controller, repository, middleware, router, or client class lacks the layer suffix', () => {
    it('reports the class name in each file', () => {
      const examples = [
        { filePath: 'apps/server/src/health/health.controller.ts', suffix: 'Controller' },
        { filePath: 'apps/server/src/health/health.repository.ts', suffix: 'Repository' },
        { filePath: 'apps/server/src/api/bad-request.middleware.ts', suffix: 'Middleware' },
        { filePath: 'apps/server/src/api/api.router.ts', suffix: 'Router' },
        { filePath: 'apps/server/src/database/database.client.ts', suffix: 'Client' },
      ];

      for (const { filePath, suffix } of examples) {
        const messages = listLayerClassMessages('export class Health {}\n', filePath);
        const classNameMessage = {
          ruleId: '@typescript-eslint/naming-convention',
          message: `Class name \`Health\` must have one of the following suffixes: ${suffix}`,
        };
        expect.soft(messages, filePath).toEqual([classNameMessage]);
      }
    });
  });

  describe('when a middleware class has the Middleware suffix', () => {
    it('reports nothing', () => {
      const code = 'export class RequestIdMiddleware {}\n';
      const filePath = 'apps/server/src/request-context/request-id.middleware.ts';
      const messages = listLayerClassMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when a router file contains a Router class and a function', () => {
    it('reports nothing', () => {
      const code = 'export class ApiRouter {}\nfunction respondWithNotFound(): void {}\n';
      const filePath = 'apps/server/src/api/api.router.ts';
      const messages = listLayerClassMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when a layer file with a required class contains only a function', () => {
    it('reports the missing class in each file', () => {
      const filePaths = [
        'apps/server/src/health/health.service.ts',
        'apps/server/src/health/health.controller.ts',
        'apps/server/src/health/health.repository.ts',
        'apps/server/src/api/api.router.ts',
        'apps/server/src/database/database.client.ts',
      ];

      for (const filePath of filePaths) {
        const messages = listLayerClassMessages(
          'export function checkHealth(): void {}\n',
          filePath
        );
        const missingClassMessage = {
          ruleId: 'local/require-layer-class',
          message: 'Add a class to the service, controller, repository, router, or client file.',
        };
        expect.soft(messages, filePath).toEqual([missingClassMessage]);
      }
    });
  });

  describe('when a middleware file contains only a function', () => {
    it('reports nothing', () => {
      const code = 'export function respondWithUnauthorized(): void {}\n';
      const filePath = 'apps/server/src/api/unauthorized.middleware.ts';
      const messages = listLayerClassMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when a domain file contains two classes', () => {
    it('reports nothing', () => {
      const code = 'export class PathReadError {}\nexport class AudioFileReadError {}\n';
      const filePath = 'apps/server/src/library-scan/library-scan.domain.ts';
      const messages = listLayerClassMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when a layer file function name does not start with a verb', () => {
    it('reports the function name', () => {
      const code = 'export function notFound(): void {}\n';
      const filePath = 'apps/server/src/api/unauthorized.middleware.ts';
      const messages = listLayerClassMessages(code, filePath);
      expect(messages).toEqual([
        {
          ruleId: '@typescript-eslint/naming-convention',
          message: expect.stringContaining('Function name `notFound` must match the RegExp'),
        },
      ]);
    });
  });
});
