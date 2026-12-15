import { appendFile, cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const WEB_BUILD_FOLDER = resolve(import.meta.dirname, '../../apps/client/dist');

export async function provideWebDirectory(
  isWebBuildCopied: boolean,
  use: (webDirectory: string) => Promise<void>
): Promise<void> {
  if (!isWebBuildCopied) {
    await use(WEB_BUILD_FOLDER);
    return;
  }

  const copiedWebBuild = await mkdtemp(join(tmpdir(), 'run-my-day-web-build-'));
  try {
    await cp(WEB_BUILD_FOLDER, copiedWebBuild, { recursive: true });
    await use(copiedWebBuild);
  } finally {
    await rm(copiedWebBuild, { recursive: true, force: true });
  }
}

export async function publishNewServiceWorkerBuild(webDirectory: string): Promise<void> {
  await appendFile(join(webDirectory, 'sw.js'), `\n// new build ${Date.now()}`);
}

export async function removeServiceWorkerBuild(webDirectory: string): Promise<void> {
  await rm(join(webDirectory, 'sw.js'));
}
