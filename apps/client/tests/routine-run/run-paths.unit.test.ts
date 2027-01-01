import { isRunPath, toRunPath, toRunStepsPath } from '../../src/routine-run/run-paths';

describe('the address of a run', () => {
  it('belongs to the page of a run and to the list of its steps', () => {
    const source = { type: 'routine' as const, id: 'morning' };

    expect(isRunPath(String(toRunPath(source)))).toBe(true);
    expect(isRunPath(String(toRunStepsPath(source)))).toBe(true);
  });

  it.each(['/', '/tasks', '/routines/morning', '/tasks/a/steps/b'])(
    'does not belong to %s',
    path => {
      expect(isRunPath(path)).toBe(false);
    }
  );
});
