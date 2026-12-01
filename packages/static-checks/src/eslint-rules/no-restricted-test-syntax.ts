import { testRestrictions } from '../syntax-restrictions';
import { createSelectorRule } from './selector-rule';

const noRestrictedTestSyntax = createSelectorRule(
  'Disallows conditionals, nested calls, and parameterized tests in test files',
  testRestrictions
);

export default noRestrictedTestSyntax;
