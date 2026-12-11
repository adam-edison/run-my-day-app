import type { Rule } from 'eslint';
import type { Node } from 'estree';

const noWrappedStringValues: Rule.RuleModule = {
  meta: {
    type: 'layout',
    docs: {
      description: 'Disallows a string pushed onto the line below its name',
      recommended: false,
    },
    schema: [],
    messages: {
      wrappedString: 'Shorten this text so it fits on the same line as its name.',
    },
  },
  create(context) {
    return {
      Property(property) {
        reportWrappedString(context, property.key, property.value);
      },
      VariableDeclarator(declarator) {
        reportWrappedString(context, declarator.id, declarator.init);
      },
      AssignmentExpression(assignment) {
        reportWrappedString(context, assignment.left, assignment.right);
      },
    };
  },
};

export default noWrappedStringValues;

function reportWrappedString(
  context: Rule.RuleContext,
  name: Node,
  value: Node | null | undefined
): void {
  if (value === null || value === undefined || !isPlainString(value)) {
    return;
  }

  const nameLine = context.sourceCode.getLoc(name).end.line;
  const valueLine = context.sourceCode.getLoc(value).start.line;

  if (valueLine > nameLine) {
    context.report({ node: value, messageId: 'wrappedString' });
  }
}

function isPlainString(value: Node): boolean {
  if (value.type === 'Literal') {
    return typeof value.value === 'string';
  }

  return value.type === 'TemplateLiteral' && value.expressions.length === 0;
}
