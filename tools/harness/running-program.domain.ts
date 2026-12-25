import { HARNESS_FOLDER_VARIABLE, STREAM_TAG_VARIABLE } from './stream-session.domain';

const FIRST_PROGRAM_PID = 1;
const CLAUDE_COMMAND = /^(\S*\/)?claude(\s|$)/;
const NODE_COMMAND = /^(\S*\/)?node\s/;
const TAG_IN_ENVIRONMENT = new RegExp(`(?:^|\\s)${STREAM_TAG_VARIABLE}=([\\w-]+)`);

export interface WantedPrograms {
  harnessFolder: string;
  ownPid: number;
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
  { harnessFolder, ownPid, isWantedTag }: WantedPrograms
): number[] {
  const programsByPid = new Map(programs.map(program => [program.pid, program]));
  const ownPids = new Set(listWithAncestors(ownPid, programsByPid).map(({ pid }) => pid));
  const stoppable = programs.filter(
    program => !ownPids.has(program.pid) && !isUnderClaude(program, programsByPid)
  );
  const tagged = stoppable.filter(program => {
    const tag = readTag(program);
    const isOwn = `${program.command} `.includes(` ${HARNESS_FOLDER_VARIABLE}=${harnessFolder} `);
    return isOwn && tag !== undefined && isWantedTag(tag);
  });
  const groupIds = new Set(tagged.map(program => program.groupId));
  const grouped = stoppable.filter(program => groupIds.has(program.groupId));
  return listWithDescendants(grouped, stoppable);
}

export function findScriptPrograms(programs: RunningProgram[], scriptPath: string): number[] {
  const scriptPrograms = programs.filter(
    ({ command }) => NODE_COMMAND.test(command) && command.includes(` ${scriptPath}`)
  );
  return listWithDescendants(scriptPrograms, programs);
}

function readTag(program: RunningProgram): string | undefined {
  return TAG_IN_ENVIRONMENT.exec(program.command)?.[1];
}

function isUnderClaude(
  program: RunningProgram,
  programsByPid: Map<number, RunningProgram>
): boolean {
  const line = listWithAncestors(program.pid, programsByPid);
  return line.some(({ command }) => CLAUDE_COMMAND.test(command));
}

function listWithAncestors(
  pid: number,
  programsByPid: Map<number, RunningProgram>
): RunningProgram[] {
  const found = new Set<RunningProgram>();
  let current = programsByPid.get(pid);

  while (current !== undefined && current.pid > FIRST_PROGRAM_PID && !found.has(current)) {
    found.add(current);
    current = programsByPid.get(current.parentPid);
  }

  return [...found];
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
