import { onTestFinished } from 'vitest';

import type { Harness } from '../../../harness/harness.domain';
import { runOutsideProgram } from '../../../harness/outside-program';

const SESSION_NAME = 'Harness connection test';
const PRINTED_ID = /backgrounded · ([0-9a-f]{8})/;

export async function startIdleClaudeSession(harness: Harness): Promise<string> {
  const { claude, repositoryFolder } = harness;
  const startArgs = ['--bg', '--remote-control', SESSION_NAME, '--name', SESSION_NAME];
  const output = await runOutsideProgram(claude, startArgs, repositoryFolder);
  const id = PRINTED_ID.exec(output)?.[1];

  if (id === undefined) {
    throw new Error(`claude printed no session id: ${output}`);
  }

  onTestFinished(async () => {
    await runOutsideProgram(claude, ['stop', id]);
    await runOutsideProgram(claude, ['rm', id]);
  });
  return id;
}
