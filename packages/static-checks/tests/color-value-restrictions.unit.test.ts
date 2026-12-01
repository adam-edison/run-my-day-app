import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

import { colorValueConfigs } from '../src/color-value-restrictions';
import { localPlugin } from '../src/eslint-rules/local-plugin';

const linter = new Linter({ cwd: '/repo' });

function listColorValueMessages(code: string, filePath: string): string[] {
  const configs: Linter.Config[] = [
    {
      files: ['**/*.{ts,tsx}'],
      languageOptions: {
        parser: tseslint.parser,
        parserOptions: { ecmaFeatures: { jsx: true } },
      },
      plugins: { local: localPlugin },
    },
    ...colorValueConfigs,
  ];
  const messages = linter.verify(code, configs, `/repo/${filePath}`);
  return messages.map(message => message.message);
}

describe('colorValueConfigs', () => {
  describe('when a screen file sets a color value', () => {
    it('reports each color value', () => {
      const message = 'Move the color value into the theme folder of the app: apps/app/src/theme.';
      const examples = [
        { code: "const errorColor = '#b00020';\n", filePath: 'apps/app/src/player/player.tsx' },
        { code: "const border = '#CCC';\n", filePath: 'apps/app/src/app.tsx' },
        { code: "const scrim = '#00000080';\n", filePath: 'apps/app/src/home/scrim.ts' },
        { code: "const scrim = 'rgb(0, 0, 0)';\n", filePath: 'apps/app/src/app.tsx' },
        {
          code: "const scrim = 'rgba(0, 0, 0, 0.5)';\n",
          filePath: 'apps/app/src/home/home.tsx',
        },
        { code: "const text = 'hsl(30 20% 15%)';\n", filePath: 'apps/app/src/home/home.tsx' },
        { code: "const text = 'hsla(30, 20%, 15%, 0.5)';\n", filePath: 'apps/app/src/app.tsx' },
        { code: "const text = 'oklch(0.3 0.02 60)';\n", filePath: 'apps/app/src/app.tsx' },
        { code: 'const glow = `0 1px 0 #ffffff`;\n', filePath: 'apps/app/src/app.tsx' },
        { code: 'const logo = <Rect fill="#4f46e5" />;\n', filePath: 'apps/app/src/logo.tsx' },
      ];

      for (const { code, filePath } of examples) {
        const messages = listColorValueMessages(code, filePath);
        expect.soft(messages, code).toEqual([message]);
      }
    });
  });

  describe('when a theme file sets a color value', () => {
    it('reports nothing', () => {
      const code = "const background = '#FBF7EF';\n";
      const filePath = 'apps/app/src/theme/colors.ts';
      const messages = listColorValueMessages(code, filePath);
      expect(messages).toEqual([]);
    });
  });

  describe('when a screen file contains text that is not a color', () => {
    it('reports nothing', () => {
      const codes = [
        "const link = '/settings#theme';\n",
        "const tagClassName = 'bg-white text-primary';\n",
        "const issue = 'Fixes #12';\n",
        "const order = 'Order #12345';\n",
      ];

      for (const code of codes) {
        const messages = listColorValueMessages(code, 'apps/app/src/app.tsx');
        expect.soft(messages, code).toEqual([]);
      }
    });
  });
});
