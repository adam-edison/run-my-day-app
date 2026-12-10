import type { SourceCode } from 'eslint';
import type * as ESTree from 'estree';

import type { ExportStatement } from './exported-names.domain';
import type { FunctionStatement } from './function-statements.domain';

export interface MoveTarget {
  sourceCode: SourceCode;
  statements: FunctionStatement[];
  lastExport: ExportStatement;
}

export type ChunkEnd = FunctionStatement | ESTree.Comment;
