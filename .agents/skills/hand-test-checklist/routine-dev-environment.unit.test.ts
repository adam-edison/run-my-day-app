import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { writeJson } from './hand-tests.mts';
import { callsOf, linesOf, makePlaces, makeRoutine } from './routine-fakes';
import { runRoutineSteps } from './routine-steps.mts';

describe('the dev environment on port 3100', () => {
  it('rebuilds from main and restarts its server after a merge that changes app files', async () => {
    const places = makePlaces();
    writeJson(places.devEnvironmentFile, { commit: 'built-commit' });
    const answers = {
      'git diff --name-only built-commit main-commit': '.agents/skills/a.mts\napps/client/src/b.ts',
    };
    const routine = makeRoutine(places, { answers });

    await runRoutineSteps(routine);

    const main = places.mainCheckout;
    const rebuild = callsOf(routine).filter(call => /^(git switch|npm|restart)/.test(call));
    expect(rebuild).toEqual([
      `git switch --detach origin/main in ${main}`,
      `npm ci in ${main}`,
      `npm run build:web in ${main}`,
      `npm run db:migrate in ${main}`,
      'restart dev server',
    ]);
    expect(linesOf(routine)).toEqual([
      'AUTO DEV-ENVIRONMENT main-com',
      'AUTO DEV-ENVIRONMENT READY',
    ]);
    expect(JSON.parse(readFileSync(places.devEnvironmentFile, 'utf8'))).toEqual({
      commit: 'main-commit',
    });
  });

  it('does not rebuild after a merge that changes only skill files', async () => {
    const places = makePlaces();
    writeJson(places.devEnvironmentFile, { commit: 'built-commit' });
    const answers = { 'git diff --name-only built-commit main-commit': '.agents/skills/a.mts' };
    const routine = makeRoutine(places, { answers });

    await runRoutineSteps(routine);

    expect(callsOf(routine).filter(call => /^(git switch|npm|restart)/.test(call))).toEqual([]);
    expect(JSON.parse(readFileSync(places.devEnvironmentFile, 'utf8'))).toEqual({
      commit: 'main-commit',
    });
  });

  it('does not rebuild while the main checkout has uncommitted changes, and reports it once', async () => {
    const places = makePlaces();
    writeJson(places.devEnvironmentFile, { commit: 'built-commit' });
    const answers = {
      'git diff --name-only built-commit main-commit': 'apps/client/src/b.ts',
      'git status --porcelain': ' M apps/client/src/b.ts',
    };
    const routine = makeRoutine(places, { answers });

    await runRoutineSteps(routine);
    await runRoutineSteps(routine);

    expect(callsOf(routine).filter(call => /^(git switch|npm|restart)/.test(call))).toEqual([]);
    expect(linesOf(routine)).toEqual([
      `AUTO DEV-ENVIRONMENT SKIPPED: uncommitted changes in ${places.mainCheckout}`,
    ]);
  });

  it('reports a failed build step', async () => {
    const places = makePlaces();
    writeJson(places.devEnvironmentFile, { commit: 'built-commit' });
    const answers = {
      'git diff --name-only built-commit main-commit': 'apps/client/src/b.ts',
      'npm run build:web': new Error('Command failed: npm run build:web\nmore detail'),
    };
    const routine = makeRoutine(places, { answers });

    await runRoutineSteps(routine);

    expect(callsOf(routine)).not.toContain('restart dev server');
    expect(linesOf(routine)).toEqual([
      'AUTO DEV-ENVIRONMENT main-com',
      'AUTO DEV-ENVIRONMENT FAILED: Command failed: npm run build:web',
    ]);
  });
});
