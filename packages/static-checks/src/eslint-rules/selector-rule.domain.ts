import type { Rule } from 'eslint';

export interface SyntaxRestriction {
  selector: string;
  message: string;
}

export interface NodeReport {
  context: Rule.RuleContext;
  node: Rule.Node;
  messages: string[];
}
