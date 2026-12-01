import { createSelectorRule } from './selector-rule';

const abbreviatedUnitName =
  '[name=/([a-z0-9](Ms|Sec|Secs|Min|Mins|Hr|Hrs|Kb|Mb|Gb)|_(MS|SEC|SECS|MIN|MINS|HR|HRS|KB|MB|GB))$/]';

const declaredNames = [
  'VariableDeclarator > Identifier.id',
  ':function > Identifier.id',
  ':function > Identifier.params',
  ':function > AssignmentPattern.params > Identifier.left',
  'ClassDeclaration > Identifier.id',
  'TSTypeAliasDeclaration > Identifier.id',
  'TSInterfaceDeclaration > Identifier.id',
  'TSPropertySignature > Identifier.key',
  'PropertyDefinition > Identifier.key',
  'TSEnumMember > Identifier.id',
];

const declaredNameSelectors = declaredNames.map(
  declaredName => `${declaredName}${abbreviatedUnitName}`
);

const noAbbreviatedUnits = createSelectorRule('Disallows abbreviated units in declared names', [
  {
    selector: declaredNameSelectors.join(', '),
    message: 'Spell out the unit in the name, such as timeoutMilliseconds instead of timeoutMs.',
  },
]);

export default noAbbreviatedUnits;
