import type { Rule } from 'eslint';

export interface SyntaxRestriction {
  selector: string;
  message: string;
}

export function createSelectorRule(
  description: string,
  restrictions: SyntaxRestriction[]
): Rule.RuleModule {
  return {
    meta: {
      type: 'suggestion',
      docs: { description, recommended: false },
      schema: [],
    },

    create(context) {
      const messagesBySelector = listMessagesBySelector(restrictions);
      const entries = [...messagesBySelector].map(([selector, messages]) => [
        selector,
        (node: Rule.Node) => reportMessages({ context, node, messages }),
      ]);
      return Object.fromEntries(entries);
    },
  };
}

function listMessagesBySelector(restrictions: SyntaxRestriction[]): Map<string, string[]> {
  const messagesBySelector = new Map<string, string[]>();

  for (const { selector, message } of restrictions) {
    const messages = messagesBySelector.get(selector) ?? [];
    messagesBySelector.set(selector, [...messages, message]);
  }

  return messagesBySelector;
}

interface NodeReport {
  context: Rule.RuleContext;
  node: Rule.Node;
  messages: string[];
}

function reportMessages({ context, node, messages }: NodeReport): void {
  messages.forEach(message => context.report({ node, message }));
}
