import { installBetterleaks } from './betterleaks-installation';
import { BetterleaksClient } from './betterleaks.client';

const FIRST_COMMAND_ARG = 2;

async function main(): Promise<void> {
  await installBetterleaks();

  const commandArgs = process.argv.slice(FIRST_COMMAND_ARG);
  const client = new BetterleaksClient();
  const { exitCode, stdout, stderr } = client.scan(commandArgs);

  process.stdout.write(stdout);
  process.stderr.write(stderr);
  process.exitCode = exitCode ?? 1;
}

await main();
