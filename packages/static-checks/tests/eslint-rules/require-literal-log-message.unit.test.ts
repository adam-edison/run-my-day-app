import { RuleTester } from 'eslint';

import requireLiteralLogMessage from '../../src/eslint-rules/require-literal-log-message';

const ruleTester = new RuleTester();

const literalMessageError = {
  message: 'Write the log message as a string literal. Pass each changing value as a log detail.',
};

ruleTester.run('require-literal-log-message', requireLiteralLogMessage, {
  valid: [
    {
      name: 'accepts a string literal message with details',
      code: "logger.logDebug('Outbox sends playlists', { playlistCount: 2 });",
    },
    {
      name: 'accepts a string literal message for each log level',
      code: "logger.logInfo('a'); logger.logWarn('b'); logger.logError('c');",
    },
    {
      name: 'accepts a string literal message in a plain function call',
      code: "logDebug('WebSocket reconnected');",
    },
    {
      name: 'accepts a variable argument of a method that is not a log method',
      code: 'logger.logEvent(message);',
    },
  ],
  invalid: [
    {
      name: 'reports a variable message',
      code: 'logger.logDebug(message);',
      errors: [literalMessageError],
    },
    {
      name: 'reports a template literal with an expression',
      code: 'logger.logWarn(`Retry in ${delay} milliseconds`);',
      errors: [literalMessageError],
    },
    {
      name: 'reports a template literal without an expression',
      code: 'logger.logInfo(`WebSocket reconnected`);',
      errors: [literalMessageError],
    },
    {
      name: 'reports a concatenated message',
      code: "this.options.logger.logError('Closed with code ' + code);",
      errors: [literalMessageError],
    },
    {
      name: 'reports a number message',
      code: 'logger.logDebug(1006);',
      errors: [literalMessageError],
    },
    {
      name: 'reports a variable message in a plain function call',
      code: 'logError(message);',
      errors: [literalMessageError],
    },
    {
      name: 'reports a call without a message',
      code: 'logger.logDebug();',
      errors: [literalMessageError],
    },
  ],
});
