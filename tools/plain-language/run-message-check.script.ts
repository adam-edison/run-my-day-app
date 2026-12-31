import { readFileSync } from 'node:fs';

import { findWritingProblem } from './plain-language-check.ts';

interface EndedTurn {
  last_assistant_message?: string;
}

const turn = JSON.parse(readFileSync(0, 'utf8')) as EndedTurn;
const reason = await findWritingProblem('message', turn.last_assistant_message ?? '');

if (reason !== undefined) {
  process.stdout.write(JSON.stringify({ decision: 'block', reason }));
}
