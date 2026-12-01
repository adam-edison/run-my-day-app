import assert from 'node:assert';

import type { Rule } from 'eslint';
import type * as ESTree from 'estree';

import { isBooleanExpression, readIdentifierName } from './boolean-expression';

export type FunctionNode = (
  ESTree.FunctionDeclaration | ESTree.FunctionExpression | ESTree.ArrowFunctionExpression
) &
  Rule.NodeParentExtension;

interface FunctionWithReturnType {
  returnType?: { typeAnnotation: { type: string } };
}

export function isBooleanFunction(
  node: FunctionNode,
  booleanReturnFunctions: Set<Rule.Node>
): boolean {
  const hasBooleanReturn = booleanReturnFunctions.has(node);
  const hasBooleanType = hasBooleanReturnType(node);
  const hasBooleanBody = hasBooleanConciseBody(node);
  const booleanSignals = [hasBooleanReturn, hasBooleanType, hasBooleanBody];
  return booleanSignals.includes(true);
}

export function readFunctionName(node: FunctionNode): string {
  if (node.type === 'FunctionDeclaration') {
    return node.id?.name ?? '';
  }

  if (node.parent.type === 'VariableDeclarator') {
    return readIdentifierName(node.parent.id);
  }

  if (node.parent.type === 'MethodDefinition') {
    return readIdentifierName(node.parent.key);
  }

  return '';
}

export function findEnclosingFunction(node: Rule.Node): Rule.Node {
  const functionTypes = ['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'];
  const { parent } = node;
  assert(parent, 'Expected a return statement inside a function');

  if (functionTypes.includes(parent.type)) {
    return parent;
  }

  return findEnclosingFunction(parent);
}

function hasBooleanReturnType(node: FunctionNode): boolean {
  const { returnType } = node as FunctionNode & FunctionWithReturnType;
  return returnType?.typeAnnotation.type === 'TSBooleanKeyword';
}

function hasBooleanConciseBody(node: FunctionNode): boolean {
  if (node.body.type === 'BlockStatement') {
    return false;
  }

  return isBooleanExpression(node.body);
}
