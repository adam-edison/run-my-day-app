import type * as ESTree from 'estree';

export function getRootName(callee: ESTree.Expression | ESTree.Super): string {
  if (callee.type === 'Identifier') {
    return callee.name;
  }

  if (callee.type === 'MemberExpression') {
    return getRootName(callee.object);
  }

  if (callee.type === 'CallExpression') {
    return getRootName(callee.callee);
  }

  return '';
}
