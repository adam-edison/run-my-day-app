import { emptyReturnRestrictions } from '../syntax-restrictions';
import { createSelectorRule } from './selector-rule';

const noEmptyReturns = createSelectorRule(
  'Disallows functions that return null or undefined',
  emptyReturnRestrictions
);

export default noEmptyReturns;
