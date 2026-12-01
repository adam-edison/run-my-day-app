import type { Rule, Scope } from 'eslint';

import { VAGUE_NAME_NOUNS } from './vague-name-nouns';

const noVagueNameNouns: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Disallows vague nouns, such as Hit and Outcome, in declared names',
      recommended: false,
    },
    schema: [],
    messages: {
      noVagueNameNouns:
        'Replace "{{noun}}" in the name with a noun that states the content, such as EnvValueLocation instead of ValueHit.',
    },
  },

  create(context) {
    return {
      'Program:exit': () => checkDeclaredNames(context),
    };
  },
};

export default noVagueNameNouns;

type NameNode = Scope.Definition['name'];

function checkDeclaredNames(context: Rule.RuleContext): void {
  const nameNodes = listDeclaredNameNodes(context.sourceCode.scopeManager.scopes);
  nameNodes.forEach(nameNode => checkNameNode(context, nameNode));
}

function listDeclaredNameNodes(scopes: Scope.Scope[]): Set<NameNode> {
  const variables = scopes.flatMap(scope => scope.variables);
  const definitions = variables.flatMap(variable => variable.defs);
  const nonImportDefinitions = definitions.filter(
    definition => definition.type !== 'ImportBinding'
  );
  const nameNodes = nonImportDefinitions.map(definition => definition.name);
  return new Set(nameNodes);
}

function checkNameNode(context: Rule.RuleContext, nameNode: NameNode): void {
  const vagueNouns = listVagueNouns(nameNode.name);
  vagueNouns.forEach(noun =>
    context.report({ node: nameNode, messageId: 'noVagueNameNouns', data: { noun } })
  );
}

function listVagueNouns(name: string): string[] {
  const wordSeparatorPattern =
    /_|(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])|(?<=[A-Za-z])(?=[0-9])/;
  const nameWords = name.split(wordSeparatorPattern);
  const lowerCaseWords = nameWords.map(word => word.toLowerCase());
  return VAGUE_NAME_NOUNS.filter(noun => lowerCaseWords.includes(noun.toLowerCase()));
}
