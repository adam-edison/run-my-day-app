import type { Rule } from 'eslint';
import type * as ESTree from 'estree';

type FunctionNode = (
  ESTree.FunctionDeclaration | ESTree.FunctionExpression | ESTree.ArrowFunctionExpression
) &
  Rule.NodeParentExtension;

interface CheckTarget {
  context: Rule.RuleContext;
  node: FunctionNode;
  minParams: number;
}

const requireDestructuredParams: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Requires a single destructured object parameter for functions with many parameters',
      recommended: false,
    },
    schema: [{ type: 'integer', minimum: 2 }],
    messages: {
      requireDestructuredParams:
        'This function takes {{actual}} positional parameters. Functions with {{minParams}} or more parameters must take a single destructured object parameter instead.',
    },
  },

  create(context) {
    const minParams = readMinParamsOption(context);
    const check = (node: FunctionNode): void => checkFunctionNode({ context, node, minParams });

    return {
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
};

export default requireDestructuredParams;

function readMinParamsOption(context: Rule.RuleContext): number {
  const defaultMinParams = 3;
  const option: number | undefined = context.options[0];
  return option ?? defaultMinParams;
}

function unwrapDefault(param: ESTree.Pattern): ESTree.Pattern {
  if (param.type === 'AssignmentPattern') {
    return param.left;
  }

  return param;
}

function isObjectPattern(param: ESTree.Pattern): boolean {
  const pattern = unwrapDefault(param);
  return pattern.type === 'ObjectPattern';
}

function isDestructuredObjectParam(params: ESTree.Pattern[]): boolean {
  const single = params.length === 1;
  const allObjectPatterns = params.every(isObjectPattern);
  return single && allObjectPatterns;
}

function hasRestParam(params: ESTree.Pattern[]): boolean {
  return params.some(param => param.type === 'RestElement');
}

function getCallArguments(node: ESTree.Node): ESTree.Node[] {
  if (node.type === 'CallExpression') {
    return node.arguments;
  }

  if (node.type === 'NewExpression') {
    return node.arguments;
  }

  return [];
}

function isCallArgument(node: FunctionNode): boolean {
  const argumentNodes = getCallArguments(node.parent);
  return argumentNodes.includes(node);
}

function isExempt(node: FunctionNode): boolean {
  const destructured = isDestructuredObjectParam(node.params);
  const rest = hasRestParam(node.params);
  const callArgument = isCallArgument(node);

  const exemptShape = destructured || rest;
  return exemptShape || callArgument;
}

function checkFunctionNode({ context, node, minParams }: CheckTarget): void {
  if (node.params.length < minParams) {
    return;
  }

  if (isExempt(node)) {
    return;
  }

  context.report({
    node,
    messageId: 'requireDestructuredParams',
    data: { minParams: String(minParams), actual: String(node.params.length) },
  });
}
