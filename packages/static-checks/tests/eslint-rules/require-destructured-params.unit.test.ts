import { RuleTester } from 'eslint';

import requireDestructuredParams from '../../src/eslint-rules/require-destructured-params';

const ruleName = 'require-destructured-params';

const ruleTester = new RuleTester();

ruleTester.run(ruleName, requireDestructuredParams, {
  valid: [
    {
      name: 'accepts a single plain identifier parameter',
      code: 'function sample(value) { return value; }',
    },
    {
      name: 'accepts a single destructured object parameter',
      code: 'function sample({ first, second, third }) { return first + second + third; }',
    },
    {
      name: 'accepts a single destructured object parameter with a default value',
      code: 'function sample({ first, second } = {}) { return first + second; }',
    },
    {
      name: 'accepts two positional parameters at the default limit',
      code: 'function sample(first, second) { return first + second; }',
    },
    {
      name: 'accepts positional parameters below a raised custom limit',
      options: [4],
      code: 'function sample(first, second, third) { return first + second + third; }',
    },
    {
      name: 'accepts positional parameters combined with a rest parameter',
      code: 'function sample(first, second, ...rest) { return [first, second, ...rest]; }',
    },
    {
      name: 'accepts an inline callback argument with three positional parameters',
      code: 'items.filter((item, index, all) => all.indexOf(item) === index);',
    },
    {
      name: 'accepts a constructor callback argument with three positional parameters',
      code: 'new Handler((first, second, third) => first + second + third);',
    },
  ],
  invalid: [
    {
      name: 'reports a function declaration with three positional parameters',
      code: 'function sample(first, second, third) { return first + second + third; }',
      errors: [{ messageId: 'requireDestructuredParams' }],
    },
    {
      name: 'reports an arrow function assigned to a variable',
      code: 'const sample = (first, second, third) => first + second + third;',
      errors: [{ messageId: 'requireDestructuredParams' }],
    },
    {
      name: 'reports an object method with three positional parameters',
      code: 'const target = { sample(first, second, third) { return first + second + third; } };',
      errors: [{ messageId: 'requireDestructuredParams' }],
    },
    {
      name: 'reports an immediately invoked function as a callee instead of an argument',
      code: '(function (first, second, third) { return first + second + third; })(1, 2, 3);',
      errors: [{ messageId: 'requireDestructuredParams' }],
    },
    {
      name: 'reports two positional parameters at a lowered custom limit',
      options: [2],
      code: 'function sample(first, second) { return first + second; }',
      errors: [{ messageId: 'requireDestructuredParams' }],
    },
    {
      name: 'reports four positional parameters at a raised custom limit',
      options: [4],
      code: 'function sample(first, second, third, fourth) { return first + second + third + fourth; }',
      errors: [{ messageId: 'requireDestructuredParams' }],
    },
  ],
});
