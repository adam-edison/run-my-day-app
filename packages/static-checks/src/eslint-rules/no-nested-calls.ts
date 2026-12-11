import { createSelectorRule } from './selector-rule';

const innerCall = 'CallExpression.arguments:not([callee.property.name="bind"])';

const noNestedCalls = createSelectorRule('Requires a named variable for each call result', [
  {
    selector: `CallExpression > ${innerCall}, NewExpression > ${innerCall}`,
    message: 'Store the call result in a named variable before passing it to another call.',
  },
  {
    selector:
      ':matches(CallExpression, NewExpression) > AwaitExpression.arguments, ' +
      'Property > AwaitExpression.value',
    message: 'Store the awaited result in a named variable before using it.',
  },
]);

export default noNestedCalls;
