import type { Rule } from 'eslint';

import { BOOLEAN_NAME_PATTERN, isBooleanExpression } from './boolean-expression';
import { findEnclosingFunction, isBooleanFunction, readFunctionName } from './boolean-function';
import type { FunctionNode } from './boolean-function.domain';
import type { FunctionCheck, ReturnNode } from './require-boolean-function-name.domain';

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
    const enclosingFunction = findEnclosingFunction(node);
    booleanReturnFunctions.add(enclosingFunction);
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
