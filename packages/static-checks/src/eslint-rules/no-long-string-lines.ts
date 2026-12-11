import type { Rule } from 'eslint';
import type * as ESTree from 'estree';

import { getRootName } from './callee-names';

const LINE_LIMIT = 100;
const TEST_NAMES = new Set(['describe', 'it', 'test']);
const TEST_FACTORIES = new Set(['each', 'for', 'runIf', 'skipIf']);

const noLongStringLines: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Disallows string literals on lines longer than 100 characters',
      recommended: false,
    },
    schema: [],
    messages: {
      longString: 'Split this string into pieces joined with + so its line fits in 100 characters.',
    },
  },
  create(context) {
    return {
      Literal(node: ESTree.Literal & Rule.NodeParentExtension) {
        if (typeof node.value === 'string') {
          checkString(context, node);
        }
      },
      TemplateLiteral(node: ESTree.TemplateLiteral & Rule.NodeParentExtension) {
        if (node.expressions.length === 0) {
          checkString(context, node);
        }
      },
    };
  },
};

export default noLongStringLines;

function checkString(context: Rule.RuleContext, node: Rule.Node): void {
  const location = node.loc;

  if (!location || isModuleSource(node) || isTestTitle(node)) {
    return;
  }

  const lines = context.sourceCode.lines.slice(location.start.line - 1, location.end.line);

  if (lines.some(line => line.length > LINE_LIMIT)) {
    context.report({ node, messageId: 'longString' });
  }
}

function isModuleSource(node: Rule.Node): boolean {
  const { parent } = node;

  if (!parent) {
    return false;
  }

  const parentType: string = parent.type;
  if (parentType === 'TSExternalModuleReference') {
    return true;
  }

  return (
    (parent.type === 'ImportDeclaration' ||
      parent.type === 'ExportNamedDeclaration' ||
      parent.type === 'ExportAllDeclaration') &&
    parent.source === node
  );
}

function isTestTitle(node: Rule.Node): boolean {
  const { parent } = node;

  if (parent?.type !== 'CallExpression' || parent.arguments[0] !== node) {
    return false;
  }

  const { callee } = parent;
  const testCallee = callee.type === 'TaggedTemplateExpression' ? callee.tag : callee;
  const testName = getRootName(testCallee);

  return TEST_NAMES.has(testName) && !isTestFactory(callee);
}

function isTestFactory(callee: ESTree.Expression | ESTree.Super): boolean {
  if (callee.type !== 'MemberExpression') {
    return false;
  }

  const { property } = callee;

  if (callee.computed) {
    return (
      property.type === 'Literal' &&
      typeof property.value === 'string' &&
      TEST_FACTORIES.has(property.value)
    );
  }

  return property.type === 'Identifier' && TEST_FACTORIES.has(property.name);
}
