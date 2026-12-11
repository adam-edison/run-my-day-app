import type { Rule, SourceCode } from 'eslint';
import type { Expression, ReturnStatement, VariableDeclaration, VariableDeclarator } from 'estree';

const noImmediateReturnOfVariable: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'Requires returning an initializer used only by the immediately following return',
      recommended: false,
    },
    fixable: 'code',
    schema: [],
    messages: {
      immediateReturn: 'Return the initializer directly instead of declaring a variable for it.',
    },
  },

  create(context) {
    return {
      ReturnStatement(statement) {
        const declaration = findPreviousConst(statement);
        const declarator = declaration?.declarations[0];
        if (
          !declaration ||
          !declarator ||
          !isReturnedOnly(context.sourceCode, declarator, statement)
        ) {
          return;
        }
        const { sourceCode } = context;
        const replacement =
          declarator.init && !hasInferredName(declarator.init)
            ? toDirectReturn(sourceCode, declaration, statement)
            : undefined;
        const start = sourceCode.getRange(declaration)[0];
        const end = sourceCode.getRange(statement)[1];
        context.report({
          node: declaration,
          messageId: 'immediateReturn',
          fix:
            replacement === undefined
              ? undefined
              : fixer => fixer.replaceTextRange([start, end], replacement),
        });
      },
    };
  },
};

export default noImmediateReturnOfVariable;

function findPreviousConst(statement: ReturnStatement & Rule.NodeParentExtension) {
  const { parent } = statement;
  const siblings = parent.type === 'BlockStatement' ? parent.body : undefined;
  const statements = parent.type === 'SwitchCase' ? parent.consequent : siblings;
  const previous = statements?.[statements.indexOf(statement) - 1];

  if (
    previous?.type === 'VariableDeclaration' &&
    previous.kind === 'const' &&
    previous.declarations.length === 1
  ) {
    return previous;
  }
}

function isReturnedOnly(
  sourceCode: SourceCode,
  declarator: VariableDeclarator,
  statement: ReturnStatement
): boolean {
  const { id, init } = declarator;

  if (id.type !== 'Identifier' || !init || ('typeAnnotation' in id && id.typeAnnotation)) {
    return false;
  }

  const [variable] = sourceCode.getDeclaredVariables(declarator);
  const uses = variable?.references.filter(reference => !reference.init);
  return uses?.length === 1 && uses[0]?.identifier === statement.argument;
}

function toDirectReturn(
  sourceCode: SourceCode,
  declaration: VariableDeclaration,
  statement: ReturnStatement
) {
  const [declarator] = declaration.declarations;
  const equals = declarator && sourceCode.getTokenAfter(declarator.id);
  const lastToken = sourceCode.getLastToken(declaration);

  if (!equals || !lastToken) {
    return;
  }

  const start = equals.range[1];
  const end = lastToken.value === ';' ? lastToken.range[0] : lastToken.range[1];
  const initializerComments = sourceCode.getCommentsInside(declaration);
  const commentBefore = initializerComments.some(
    comment => sourceCode.getRange(comment)[0] < start
  );
  const commentAfter =
    sourceCode.getTokensBetween(declaration, statement, { includeComments: true }).length > 0;
  const returnComments = sourceCode.getCommentsInside(statement);

  if (commentBefore || commentAfter || returnComments.length > 0) {
    return;
  }

  const initializer = sourceCode.text.slice(start, end).trim();
  return initializerComments.length > 0 ? `return (\n${initializer}\n);` : `return ${initializer};`;
}

function hasInferredName(initializer: Expression): boolean {
  if ('expression' in initializer && initializer.type.startsWith('TS')) {
    return hasInferredName(initializer.expression as Expression);
  }
  return (
    initializer.type === 'ArrowFunctionExpression' ||
    ((initializer.type === 'FunctionExpression' || initializer.type === 'ClassExpression') &&
      !initializer.id)
  );
}
