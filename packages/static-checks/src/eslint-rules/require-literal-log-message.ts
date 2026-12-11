import type { Rule } from 'eslint';
import type { CallExpression, Node } from 'estree';

const LOG_FUNCTION_NAME = /^log(Debug|Info|Warn|Error)$/u;
const LOGGER_LEVEL_NAME = /^(debug|info|warn)$/u;
const NOT_A_LOG_CALL = -1;

const requireLiteralLogMessage: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Requires a string literal as the log message',
      recommended: false,
    },
    schema: [],
    messages: {
      literalMessage:
        'Write the log message as a string literal. Pass each changing value as a log detail.',
    },
  },
  create(context) {
    return {
      CallExpression(call: CallExpression & Rule.NodeParentExtension) {
        const position = findMessagePosition(call);

        if (position === NOT_A_LOG_CALL) {
          return;
        }

        const message = call.arguments[position];

        if (message === undefined || !isFixedTextMessage(message)) {
          context.report({ node: message ?? call, messageId: 'literalMessage' });
        }
      },
    };
  },
};

export default requireLiteralLogMessage;

function findMessagePosition(call: CallExpression): number {
  const { callee } = call;

  if (callee.type === 'Identifier') {
    return LOG_FUNCTION_NAME.test(callee.name) ? 0 : NOT_A_LOG_CALL;
  }

  if (callee.type !== 'MemberExpression' || callee.property.type !== 'Identifier') {
    return NOT_A_LOG_CALL;
  }

  return findMethodMessagePosition(callee.property.name, callee.object);
}

function findMethodMessagePosition(methodName: string, object: Node): number {
  if (LOG_FUNCTION_NAME.test(methodName)) {
    return 0;
  }

  if (!isLoggerClient(object)) {
    return NOT_A_LOG_CALL;
  }

  if (LOGGER_LEVEL_NAME.test(methodName)) {
    return 0;
  }

  return methodName === 'error' ? 1 : NOT_A_LOG_CALL;
}

function isLoggerClient(object: Node): boolean {
  if (object.type === 'Identifier') {
    return object.name === 'loggerClient';
  }

  if (object.type === 'MemberExpression' && object.property.type === 'Identifier') {
    return object.property.name === 'loggerClient';
  }

  return false;
}

function isFixedTextMessage(message: Node): boolean {
  if (message.type === 'Literal') {
    return typeof message.value === 'string';
  }

  if (message.type === 'BinaryExpression' && message.operator === '+') {
    return isFixedTextMessage(message.left) && isFixedTextMessage(message.right);
  }

  return false;
}
