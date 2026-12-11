import { createSelectorRule } from './selector-rule';

const noSwitch = createSelectorRule('Disallows switch statements', [
  {
    selector: 'SwitchStatement',
    message:
      'Use a Record lookup table for a mapping, ' +
      'or if statements when a branch needs the narrowed value.',
  },
]);

export default noSwitch;
