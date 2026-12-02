import { type PhoneTest, runMaestro, runPhoneTest, runStep } from '../_fixtures/phone-test';

const DEVICE_NAME = process.env.IOS_DEVICE ?? 'iPhone 17';

async function runIosTest({ env }: PhoneTest): Promise<void> {
  startSimulator(env);
  installApp(env);
  runMaestro('ios', env);
}

function startSimulator(env: NodeJS.ProcessEnv): void {
  const commandArgs = ['simctl', 'bootstatus', DEVICE_NAME, '-b'];
  runStep({ command: 'xcrun', commandArgs, env });
}

function installApp(env: NodeJS.ProcessEnv): void {
  const prebuildArgs = ['expo', 'prebuild', '--platform', 'ios'];
  const installArgs = [
    'expo',
    'run:ios',
    '--configuration',
    'Release',
    '--no-bundler',
    '--device',
    DEVICE_NAME,
  ];
  runStep({ command: 'npx', commandArgs: prebuildArgs, env });
  runStep({ command: 'npx', commandArgs: installArgs, env });
}

await runPhoneTest(runIosTest);
