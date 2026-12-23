import { text } from 'node:stream/consumers';

import { replyOnGitHub } from './github-reply';
import { printResult } from './harness';
import { readHarness } from './harness-settings';

const [, , link] = process.argv;

await printResult(async () => {
  const harness = readHarness();
  const replyText = await text(process.stdin);
  return replyOnGitHub(harness, { link, text: replyText });
});
