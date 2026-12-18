import { describe, expect, it } from 'vitest';
import { designFilePath } from './designs.mts';

describe('finding a design file for a design address', () => {
  it('maps the address to the file in the worktree design folder', () => {
    const path = designFilePath('/r', '/design/run-my-day-app-597/screens/tasks.html');

    expect(path).toBe('/r/run-my-day-app-597/docs/design/screens/tasks.html');
  });

  it('maps an encoded space in the file name', () => {
    const path = designFilePath('/r', '/design/run-my-day-app/screens/task%20list.png');

    expect(path).toBe('/r/run-my-day-app/docs/design/screens/task list.png');
  });

  it('refuses a folder whose name does not start with run-my-day-app', () => {
    expect(designFilePath('/r', '/design/other-app/index.html')).toBeUndefined();
  });

  it('refuses a path that climbs out of the design folder', () => {
    const path = designFilePath('/r', '/design/run-my-day-app/..%2F..%2Fsecrets.txt');

    expect(path).toBeUndefined();
  });

  it('refuses a folder name that hides a slash', () => {
    const path = designFilePath('/r', '/design/run-my-day-app%2F..%2Fother/index.html');

    expect(path).toBeUndefined();
  });

  it('refuses the design folder itself', () => {
    expect(designFilePath('/r', '/design/run-my-day-app/.')).toBeUndefined();
  });

  it('refuses an address with a broken percent code', () => {
    expect(designFilePath('/r', '/design/run-my-day-app/%E0%A4%A.html')).toBeUndefined();
  });
});
