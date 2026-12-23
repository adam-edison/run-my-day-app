import { HARNESS_FOLDER_VARIABLE, STREAM_TAG_VARIABLE } from './stream-session.domain';

const FIRST_PROGRAM_PID = 1;
const CLAUDE_COMMAND = /^(\S*\/)?claude(\s|$)/;
const NODE_COMMAND = /^(\S*\/)?node\s/;
const TAG_IN_ENVIRONMENT = new RegExp(`(?:^|\\s)${STREAM_TAG_VARIABLE}=([\\w-]+)`);

export interface WantedPrograms {
  harnessFolder: string;
  isWantedTag: (tag: string) => boolean;
}

export interface RunningProgram {
  pid: number;
  parentPid: number;
  groupId: number;
  command: string;
}

export function findTaggedPrograms(
  programs: RunningProgram[],
  { harnessFolder, isWantedTag }: WantedPrograms
): number[] {
  const programsByPid = new Map(programs.map(program => [program.pid, program]));
  const stoppable = programs.filter(program => !isUnderClaude(program, programsByPid));
  const tagged = stoppable.filter(program => {
    const tag = readTag(program);
    const isOwn = `${program.command} `.includes(` ${HARNESS_FOLDER_VARIABLE}=${harnessFolder} `);
    return isOwn && tag !== undefined && isWantedTag(tag);
  });
  const groupIds = new Set(tagged.map(program => program.groupId));
  const grouped = stoppable.filter(program => groupIds.has(program.groupId));
  return listWithDescendants(grouped, stoppable);
}

export function findCheckPrograms(programs: RunningProgram[], checkScriptPath: string): number[] {
  const checks = programs.filter(
    ({ command }) => NODE_COMMAND.test(command) && command.includes(` ${checkScriptPath}`)
  );
  return listWithDescendants(checks, programs);
}

function readTag(program: RunningProgram): string | undefined {
  return TAG_IN_ENVIRONMENT.exec(program.command)?.[1];
}

function isUnderClaude(
  program: RunningProgram,
  programsByPid: Map<number, RunningProgram>
): boolean {
  const visited = new Set<number>();
  let current: RunningProgram | undefined = program;

  while (current !== undefined && current.pid > FIRST_PROGRAM_PID && !visited.has(current.pid)) {
    if (CLAUDE_COMMAND.test(current.command)) {
      return true;
    }

    visited.add(current.pid);
    current = programsByPid.get(current.parentPid);
  }

  return false;
}

function listWithDescendants(roots: RunningProgram[], programs: RunningProgram[]): number[] {
  const found = new Set(roots.map(program => program.pid));
  let previousSize = 0;

  while (found.size > previousSize) {
    previousSize = found.size;
    const children = programs.filter(program => found.has(program.parentPid));
    children.forEach(child => found.add(child.pid));
  }

  return [...found];
}
