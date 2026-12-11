import type { Rule } from 'eslint';
import type * as ESTree from 'estree';

import { getRootName } from './callee-names';
import type { DescribeCallback } from './no-code-in-describe-body.domain';

const noCodeInDescribeBody: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Allows only describe and it calls in a describe body',
      recommended: false,
    },
    schema: [],
    messages: {
      codeInDescribe:
        'A describe body contains only describe and it calls. ' +
        'Move setup into a helper or a hook at the top level of the file.',
    },
  },

  create(context) {
    return {
      CallExpression: call => checkDescribeCall(context, call),
    };
  },
};

export default noCodeInDescribeBody;

function findDescribeCallbacks(call: ESTree.CallExpression): DescribeCallback[] {
  const name = getRootName(call.callee);

  if (name !== 'describe') {
    return [];
  }

  return call.arguments.filter(isFunction);
}

function listBodyNodes(callback: DescribeCallback): ESTree.Node[] {
  if (callback.body.type === 'BlockStatement') {
    return callback.body.body.map(toBodyNode);
  }

  return [callback.body];
}

function isFunction(node: ESTree.Node): node is DescribeCallback {
  return node.type === 'FunctionExpression' || node.type === 'ArrowFunctionExpression';
}

function toBodyNode(statement: ESTree.Statement): ESTree.Node {
  if (statement.type === 'ExpressionStatement') {
    return statement.expression;
  }

  return statement;
}

function isBodyCall(node: ESTree.Node): boolean {
  if (node.type !== 'CallExpression') {
    return false;
  }

  const bodyCalls = new Set(['describe', 'it']);
  const rootName = getRootName(node.callee);
  return bodyCalls.has(rootName);
}

function reportNode(context: Rule.RuleContext, node: ESTree.Node): void {
  context.report({ node, messageId: 'codeInDescribe' });
}

function checkDescribeCall(context: Rule.RuleContext, call: ESTree.CallExpression): void {
  const callbacks = findDescribeCallbacks(call);
  const bodyNodes = callbacks.flatMap(listBodyNodes);

  const otherNodes = bodyNodes.filter(node => !isBodyCall(node));
  otherNodes.forEach(node => reportNode(context, node));
}
