export const HARNESS_LABEL = 'run-my-day.harness';
export const PACKAGES_LABEL = 'run-my-day.packages';
export const TEST_RUN_LABEL = 'run-my-day.test-run';
export const APP_COPY_LABEL = 'run-my-day.app-copy';
export const HTTPS_PORT_LABEL = 'run-my-day.https-port';

const LIST_SEPARATOR = '|';

export type PartKind = 'container' | 'network' | 'volume';

export interface ContainerPart {
  kind: PartKind;
  id: string;
  testRunPid: number | undefined;
  appCopyId: string | undefined;
}

export interface CurrentWork {
  appCopyIds: Set<string>;
  isRunning: (pid: number) => boolean;
}

export function writeListFormat(kind: PartKind): string {
  const id = kind === 'volume' ? '{{.Name}}' : '{{.ID}}';
  const labels = [TEST_RUN_LABEL, APP_COPY_LABEL].map(label => `{{.Label "${label}"}}`);
  return [kind, id, ...labels].join(LIST_SEPARATOR);
}

export function readListedParts(output: string): ContainerPart[] {
  const lines = output.split('\n').filter(line => line !== '');
  const parts = lines.map(line => {
    const [kind, id = '', testRunPid = '', appCopyId = ''] = line.split(LIST_SEPARATOR);
    return {
      kind: kind as PartKind,
      id,
      testRunPid: testRunPid === '' ? undefined : Number(testRunPid),
      appCopyId: appCopyId === '' ? undefined : appCopyId,
    };
  });
  return parts.filter(part => part.testRunPid !== undefined || part.appCopyId !== undefined);
}

export function findLeftoverParts(parts: ContainerPart[], current: CurrentWork): ContainerPart[] {
  return parts.filter(({ testRunPid, appCopyId }) => {
    const isOldTestRun = testRunPid !== undefined && !current.isRunning(testRunPid);
    const isOldAppCopy = appCopyId !== undefined && !current.appCopyIds.has(appCopyId);
    return isOldTestRun || isOldAppCopy;
  });
}
