import { installBetterleaks, runBetterleaks } from './betterleaks';

const FIRST_COMMAND_ARG = 2;

await installBetterleaks();
const commandArgs = process.argv.slice(FIRST_COMMAND_ARG);
const { status, stdout, stderr } = runBetterleaks(commandArgs);
process.stdout.write(stdout);
process.stderr.write(stderr);
process.exitCode = status ?? 1;
