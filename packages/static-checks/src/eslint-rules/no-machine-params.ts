import { createSelectorRule } from './selector-rule';

const noMachineParams = createSelectorRule('Disallows params properties in machine files', [
  {
    selector:
      'Property:matches([computed=false][key.name="params"], [key.value="params"], ' +
      '[key.type="TemplateLiteral"][key.expressions.length=0][key.quasis.0.value.cooked="params"])',
    message: 'Give the piece the event it needs with assertEvent instead of passing params.',
  },
]);

export default noMachineParams;
