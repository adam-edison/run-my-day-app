import type { SourceCode } from 'eslint';

import type { TopLevelStatement } from './exported-names.domain';

export interface DirectivePair {
  disableStart: number;
  enableStart: number;
}

export interface SharedPairTarget {
  sourceCode: SourceCode;
  pairs: DirectivePair[];
  statements: TopLevelStatement[];
}
