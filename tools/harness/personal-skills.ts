import { lstat, mkdir, readlink, symlink } from 'node:fs/promises';
import { join } from 'node:path';

import type { Harness } from './harness.domain';

const SKILL_NAMES = [
  'harness-start',
  'harness-stop',
  'harness-status',
  'harness-reconnect',
  'harness-free',
  'harness-done',
  'harness-open-app',
];

export async function linkHarnessSkills(harness: Harness): Promise<string[]> {
  const links = SKILL_NAMES.map(skillName => linkSkill(harness, skillName));
  const lines = await Promise.all(links);
  return lines.flat();
}

async function linkSkill(harness: Harness, skillName: string): Promise<string[]> {
  const skillFolder = join(harness.repositoryFolder, '.agents/skills', skillName);
  const linkPath = join(harness.personalSkillsFolder, skillName);
  const isTaken = await hasEntry(linkPath);

  if (!isTaken) {
    await mkdir(harness.personalSkillsFolder, { recursive: true });
    await symlink(skillFolder, linkPath);
    return [`Added the ${skillName} skill to ${harness.personalSkillsFolder}`];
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
