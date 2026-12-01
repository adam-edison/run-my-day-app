import { createSelectorRule } from './selector-rule';
import { listTypeNameSelectors } from './type-name-selectors';

const typeNameSelectors = listTypeNameSelectors('[name=/Without([A-Z0-9]|$)/]');

const noWithoutTypeNames = createSelectorRule('Disallows Without in type names', [
  {
    selector: typeNameSelectors.join(', '),
    message: 'Use the noun for what the type is, such as ScannedFile instead of FileWithoutReadAt.',
  },
]);

export default noWithoutTypeNames;
