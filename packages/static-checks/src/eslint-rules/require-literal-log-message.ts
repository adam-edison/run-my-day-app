import { createSelectorRule } from './selector-rule';

const logMethodName = '/^log(Debug|Info|Warn|Error)$/';

const logCalls = [
  `CallExpression[callee.property.name=${logMethodName}]`,
  `CallExpression[callee.name=${logMethodName}]`,
];

const logCallSelectors = logCalls.map(logCall => `${logCall}:not([arguments.0.value=/^/])`);

const requireLiteralLogMessage = createSelectorRule(
  'Requires a string literal as the log message',
  [
    {
      selector: logCallSelectors.join(', '),
      message:
        'Write the log message as a string literal. Pass each changing value as a log detail.',
    },
  ]
);

export default requireLiteralLogMessage;
