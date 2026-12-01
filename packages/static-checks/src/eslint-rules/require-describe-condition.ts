import type { Rule } from 'eslint';
import type * as ESTree from 'estree';

import { findDescribeCallbacks, listBodyNodes } from './no-code-in-describe-body';

const CONDITION_WORDS = new Set(['when', 'with', 'without']);

const requireDescribeCondition: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Requires each describe title to state a condition',
      recommended: false,
    },
    schema: [],
    messages: {
      missingCondition:
        'Start a describe title with when, with, or without. A top-level describe that contains only describe calls may state the subject instead.',
    },
  },

  create(context) {
    return {
      CallExpression: call => checkDescribeCall(context, call),
    };
  },
};

export default requireDescribeCondition;

function readTitle(call: ESTree.CallExpression): string {
  const titleNode = call.arguments[0];

  if (titleNode?.type === 'Literal' && typeof titleNode.value === 'string') {
    return titleNode.value;
  }

  if (titleNode?.type === 'TemplateLiteral') {
    return titleNode.quasis[0]?.value.cooked ?? '';
  }

  return '';
}

function isConditionTitle(title: string): boolean {
  const firstWord = title.split(' ')[0] ?? '';
  return CONDITION_WORDS.has(firstWord);
}

function isDescribeCall(node: ESTree.Node): boolean {
  if (node.type !== 'CallExpression') {
    return false;
  }

  return findDescribeCallbacks(node).length > 0;
}

function isNestedDescribe(context: Rule.RuleContext, call: ESTree.CallExpression): boolean {
  const ancestors = context.sourceCode.getAncestors(call);
  return ancestors.some(isDescribeCall);
}

function hasOnlyDescribeCalls(call: ESTree.CallExpression): boolean {
  const callbacks = findDescribeCallbacks(call);
  const bodyNodes = callbacks.flatMap(listBodyNodes);
  return bodyNodes.every(isDescribeCall);
}

function isSubjectDescribe(context: Rule.RuleContext, call: ESTree.CallExpression): boolean {
  if (isNestedDescribe(context, call)) {
    return false;
  }

  return hasOnlyDescribeCalls(call);
}

function checkDescribeCall(context: Rule.RuleContext, call: ESTree.CallExpression): void {
  if (!isDescribeCall(call)) {
    return;
  }

  const title = readTitle(call);

  if (isConditionTitle(title)) {
    return;
  }

  if (isSubjectDescribe(context, call)) {
    return;
  }

  context.report({ node: call, messageId: 'missingCondition' });
}
