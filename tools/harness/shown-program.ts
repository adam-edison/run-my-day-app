import { spawn, type SpawnOptions } from 'node:child_process';
import { once } from 'node:events';

const FAILED_EXIT_CODE = 1;

export interface ProgramResult {
  exitCode: number;
  output: string;
}

export async function showProgram(
  path: string,
  programArgs: string[],
  options: Pick<SpawnOptions, 'cwd' | 'env'> = {}
): Promise<ProgramResult> {
  const program = spawn(path, programArgs, { ...options, stdio: ['ignore', 'pipe', 'pipe'] });
  const output: string[] = [];
  program.stdout.setEncoding('utf8').on('data', (text: string) => {
    output.push(text);
    process.stdout.write(text);
  });
  program.stderr.setEncoding('utf8').on('data', (text: string) => {
    output.push(text);
    process.stderr.write(text);
  });
  const [exitCode] = (await once(program, 'close')) as [number | null];
  return { exitCode: exitCode ?? FAILED_EXIT_CODE, output: output.join('') };
}
