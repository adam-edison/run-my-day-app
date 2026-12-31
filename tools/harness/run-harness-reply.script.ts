import { text } from 'node:stream/consumers';

import { findWritingProblem } from '../plain-language/plain-language-check';
import { replyOnGitHub } from './github-reply';
import { printResult } from './harness';
import { readHarness } from './harness-settings';
import { HarnessError } from './harness.error';

const [, , link] = process.argv;

await printResult(async () => {
  const harness = readHarness();
  const replyText = await text(process.stdin);
  const problem = await findWritingProblem('GitHub text', replyText);

  if (problem !== undefined) {
    throw new HarnessError(problem);
  }

  return replyOnGitHub(harness, { link, text: replyText });
});
