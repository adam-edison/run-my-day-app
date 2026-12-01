import type { Rule } from 'eslint';
import type * as ESTree from 'estree';

import { BOOLEAN_NAME_PATTERN, isBooleanExpression } from './boolean-expression';
import {
  findEnclosingFunction,
  type FunctionNode,
  isBooleanFunction,
  readFunctionName,
} from './boolean-function';

type ReturnNode = ESTree.ReturnStatement & Rule.NodeParentExtension;

interface FunctionCheck {
  context: Rule.RuleContext;
  node: FunctionNode;
  booleanReturnFunctions: Set<Rule.Node>;
}

const requireBooleanFunctionName: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Requires the is or has prefix on a function that returns true or false',
      recommended: false,
    },
    schema: [],
    messages: {
      requireBooleanFunctionName:
        'A function that returns true or false must have a name that starts with is or has.',
    },
  },

  create(context) {
    const booleanReturnFunctions = new Set<Rule.Node>();

    return {
      ReturnStatement: (node: ReturnNode) => addBooleanReturnFunction(node, booleanReturnFunctions),
      ':function:exit': (node: FunctionNode) =>
        checkFunctionName({ context, node, booleanReturnFunctions }),
    };
  },
};

export default requireBooleanFunctionName;

function addBooleanReturnFunction(node: ReturnNode, booleanReturnFunctions: Set<Rule.Node>): void {
  if (!node.argument) {
    return;
  }

  if (isBooleanExpression(node.argument)) {
    booleanReturnFunctions.add(findEnclosingFunction(node));
  }
}

function checkFunctionName({ context, node, booleanReturnFunctions }: FunctionCheck): void {
  const isBoolean = isBooleanFunction(node, booleanReturnFunctions);
  const name = readFunctionName(node);

  if (!isBoolean || name === '') {
    return;
  }

  if (BOOLEAN_NAME_PATTERN.test(name)) {
    return;
  }

  context.report({ node, messageId: 'requireBooleanFunctionName' });
}
