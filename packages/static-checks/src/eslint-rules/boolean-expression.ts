import type * as ESTree from 'estree';

export const BOOLEAN_NAME_PATTERN = /^(is|has)[A-Z]/;

export function isBooleanExpression(node: ESTree.Node): boolean {
  if (node.type === 'BinaryExpression') {
    return isComparison(node);
  }

  if (node.type === 'UnaryExpression') {
    return node.operator === '!';
  }

  if (node.type === 'Literal') {
    return typeof node.value === 'boolean';
  }

  if (node.type === 'LogicalExpression') {
    return isBooleanLogicalExpression(node);
  }

  if (node.type === 'CallExpression') {
    return isBooleanCall(node);
  }

  return false;
}

export function readIdentifierName(node: ESTree.Node): string {
  if (node.type === 'Identifier') {
    return node.name;
  }

  return '';
}

function isComparison(node: ESTree.BinaryExpression): boolean {
  const comparisonOperators = ['===', '!==', '==', '!=', '<', '>', '<=', '>=', 'instanceof', 'in'];
  return comparisonOperators.includes(node.operator);
}

function isBooleanLogicalExpression(node: ESTree.LogicalExpression): boolean {
  const isLeftBoolean = isBooleanExpression(node.left);
  const isRightBoolean = isBooleanExpression(node.right);
  return isLeftBoolean && isRightBoolean;
}

function isBooleanCall(node: ESTree.CallExpression): boolean {
  const booleanMethodNames = ['includes', 'some', 'every', 'has', 'startsWith', 'endsWith', 'test'];
  const calleeName = readCalleeName(node.callee);

  const isBooleanMethod = booleanMethodNames.includes(calleeName);
  const isBooleanFunctionCall = BOOLEAN_NAME_PATTERN.test(calleeName);
  return isBooleanMethod || isBooleanFunctionCall;
}

function readCalleeName(callee: ESTree.Node): string {
  if (callee.type === 'MemberExpression') {
    return readIdentifierName(callee.property);
  }

  return readIdentifierName(callee);
}
