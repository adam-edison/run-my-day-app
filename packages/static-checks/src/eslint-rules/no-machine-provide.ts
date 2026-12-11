import { createSelectorRule } from './selector-rule';

const noMachineProvide = createSelectorRule('Disallows provide calls in machine files', [
  {
    selector:
      'CallExpression > MemberExpression.callee:matches(' +
      '[computed=false][property.name="provide"], [property.value="provide"], ' +
      '[property.type="TemplateLiteral"][property.expressions.length=0]' +
      '[property.quasis.0.value.cooked="provide"])',
    message:
      'Build the machine in one factory with its real ports ' +
      'instead of providing implementations later.',
  },
]);

export default noMachineProvide;
