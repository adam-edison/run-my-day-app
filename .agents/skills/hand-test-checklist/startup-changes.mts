const START_COPY_SCRIPT = '.agents/skills/hand-test-checklist/start-copy.mts';
const SERVER_FIXTURES_PREFIX = 'apps/server/tests/_fixtures/';

export function changesStartUp(changedFiles: string[]): boolean {
  return changedFiles.some(file => file === START_COPY_SCRIPT || file.startsWith(SERVER_FIXTURES_PREFIX));
}
