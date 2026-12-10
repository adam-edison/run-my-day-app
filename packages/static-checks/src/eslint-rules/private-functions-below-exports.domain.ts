import type { Rule } from 'eslint';
import type * as ESTree from 'estree';

import type { ExportStatement } from './exported-names.domain';
import type { FunctionStatement } from './function-statements.domain';

export interface ProgramTarget {
  context: Rule.RuleContext;
  program: ESTree.Program;
  lastExport: ExportStatement;
}

export interface ReportTarget {
  context: Rule.RuleContext;
  statement: FunctionStatement;
  fix?: Rule.ReportFixer;
}
