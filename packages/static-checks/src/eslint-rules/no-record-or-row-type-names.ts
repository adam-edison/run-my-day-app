import { createSelectorRule } from './selector-rule';
import { listTypeNameSelectors } from './type-name-selectors';

const typeNameSelectors = listTypeNameSelectors('[name=/(Record|Row)s?([A-Z0-9]|$)/]');

const noRecordOrRowTypeNames = createSelectorRule('Disallows Record and Row in type names', [
  {
    selector: typeNameSelectors.join(', '),
    message: 'Use the domain noun in the type name, such as User instead of UserRecord or UserRow.',
  },
]);

export default noRecordOrRowTypeNames;
