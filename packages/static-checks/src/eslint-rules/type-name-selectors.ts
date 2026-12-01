export function listTypeNameSelectors(nameFilter: string): string[] {
  const typeNameNodeSelectors = [
    'ClassDeclaration > Identifier.id',
    'TSTypeAliasDeclaration > Identifier.id',
    'TSInterfaceDeclaration > Identifier.id',
    'TSEnumDeclaration > Identifier.id',
  ];

  return typeNameNodeSelectors.map(nodeSelector => `${nodeSelector}${nameFilter}`);
}
