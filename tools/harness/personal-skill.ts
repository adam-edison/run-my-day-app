import { lstat, mkdir, readlink, symlink } from 'node:fs/promises';
import { join } from 'node:path';

import type { Harness } from './harness.domain';

const SKILL_NAME = 'harness-reconnect';

export async function linkReconnectSkill(harness: Harness): Promise<string[]> {
  const skillFolder = join(harness.repositoryFolder, '.agents/skills', SKILL_NAME);
  const linkPath = join(harness.personalSkillsFolder, SKILL_NAME);
  const isTaken = await hasEntry(linkPath);

  if (!isTaken) {
    await mkdir(harness.personalSkillsFolder, { recursive: true });
    await symlink(skillFolder, linkPath);
    return [`Added the ${SKILL_NAME} skill to ${harness.personalSkillsFolder}`];
  }

  const target = await readLinkTarget(linkPath);
  return target === skillFolder ? [] : [`${linkPath} is not the harness's skill, and was kept`];
}

async function hasEntry(path: string): Promise<boolean> {
  try {
    await lstat(path);
    return true;
  } catch {
    return false;
  }
}

async function readLinkTarget(path: string): Promise<string | undefined> {
  try {
    return await readlink(path);
  } catch {
    return undefined;
  }
}
