import { readFileSync } from 'node:fs';

import { findWritingProblem } from './plain-language-check.ts';

const READY = 'Send exactly this text now.';
const CHECK_AGAIN = 'Correct the draft, and check it again before you send it.';

const [, , path = ''] = process.argv;
const reason = await findWritingProblem('message', readFileSync(path, 'utf8'));

process.stdout.write(reason === undefined ? `${READY}\n` : `${reason}\n\n${CHECK_AGAIN}\n`);
