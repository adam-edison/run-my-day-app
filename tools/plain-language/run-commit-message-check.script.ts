import { readFileSync } from 'node:fs';

import { findWritingProblem } from './plain-language-check.ts';

const COMMENT_LINE = /^#.*\n?/gm;
const WRITTEN_BY_GIT = /^(?:Merge|Revert|fixup!|squash!) /;

const [, , path = ''] = process.argv;
const message = readFileSync(path, 'utf8').replace(COMMENT_LINE, '');
const reason = WRITTEN_BY_GIT.test(message)
  ? undefined
  : await findWritingProblem('commit message', message);

if (reason !== undefined) {
  process.stderr.write(`${reason}\n`);
  process.exitCode = 1;
}
