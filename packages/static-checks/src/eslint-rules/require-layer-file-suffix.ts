import { basename } from 'node:path';

import type { Rule } from 'eslint';

import type { SuffixOptions } from './require-layer-file-suffix.domain';

const requireLayerFileSuffix: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Requires each file name to end in one of the allowed layer suffixes',
      recommended: false,
    },
    schema: [
      {
        type: 'object',
        properties: { suffixes: { type: 'array', items: { type: 'string' } } },
        required: ['suffixes'],
        additionalProperties: false,
      },
    ],
    messages: {
      missingSuffix: 'End the file name in one of these layer suffixes: {{suffixes}}.',
    },
  },

  create(context) {
    const [{ suffixes }] = context.options as [SuffixOptions];
    const fileName = basename(context.filename);
    const hasLayerSuffix = suffixes.some(suffix => fileName.endsWith(`.${suffix}.ts`));

    return {
      Program: program => {
        if (hasLayerSuffix) {
          return;
        }

        const suffixList = suffixes.map(suffix => `.${suffix}.ts`).join(', ');
        context.report({
          node: program,
          messageId: 'missingSuffix',
          data: { suffixes: suffixList },
        });
      },
    };
  },
};

export default requireLayerFileSuffix;
