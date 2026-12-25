import { describe, expect, it } from 'vitest';

import { findScriptPrograms, findTaggedPrograms } from '../../harness/running-program.domain';

const HARNESS = '/repositories/run-my-day';
const TAG = `RUN_MY_DAY_STREAM_TAG=old RUN_MY_DAY_HARNESS_FOLDER=${HARNESS}`;

describe('finding the programs that a stream left behind', () => {
  it('finds a tagged program, its child, and the shell that started it', () => {
    const programs = [
      { pid: 10, parentPid: 1, groupId: 10, command: '/bin/zsh -c node server.js' },
      { pid: 11, parentPid: 10, groupId: 10, command: `node server.js ${TAG}` },
      { pid: 12, parentPid: 11, groupId: 12, command: 'sleep 1000' },
      { pid: 13, parentPid: 1, groupId: 13, command: 'node other.js' },
    ];

    const pids = findTaggedPrograms(programs, {
      harnessFolder: HARNESS,
      ownPid: 99,
      isWantedTag: tag => tag === 'old',
    });

    expect(pids).toEqual([10, 11, 12]);
  });

  it('leaves a program whose tag is not wanted', () => {
    const programs = [{ pid: 11, parentPid: 1, groupId: 11, command: `node server.js ${TAG}` }];

    const pids = findTaggedPrograms(programs, {
      harnessFolder: HARNESS,
      ownPid: 99,
      isWantedTag: tag => tag === 'new',
    });

    expect(pids).toEqual([]);
  });

  it('leaves the tagged programs of another harness, also when its folder name starts the same', () => {
    const programs = [
      { pid: 11, parentPid: 1, groupId: 11, command: `node server.js ${TAG}-copy` },
    ];

    const pids = findTaggedPrograms(programs, {
      harnessFolder: HARNESS,
      ownPid: 99,
      isWantedTag: () => true,
    });

    expect(pids).toEqual([]);
  });

  it('leaves the harness command that asks, and the shell that runs it', () => {
    const programs = [
      { pid: 40, parentPid: 1, groupId: 40, command: '/bin/zsh -c free-stream' },
      { pid: 41, parentPid: 40, groupId: 40, command: `node free-stream.js ${TAG}` },
      { pid: 42, parentPid: 1, groupId: 42, command: `node server.js ${TAG}` },
    ];

    const pids = findTaggedPrograms(programs, {
      harnessFolder: HARNESS,
      ownPid: 41,
      isWantedTag: () => true,
    });

    expect(pids).toEqual([42]);
  });

  it('leaves Claude Code itself and every program that it still runs', () => {
    const programs = [
      { pid: 20, parentPid: 1, groupId: 20, command: `/usr/local/bin/claude daemon run ${TAG}` },
      { pid: 21, parentPid: 20, groupId: 21, command: `claude bg-spare ${TAG}` },
      { pid: 22, parentPid: 21, groupId: 22, command: '/bin/zsh -c npm test' },
      { pid: 23, parentPid: 22, groupId: 22, command: `node test.js ${TAG}` },
    ];

    const pids = findTaggedPrograms(programs, {
      harnessFolder: HARNESS,
      ownPid: 99,
      isWantedTag: () => true,
    });

    expect(pids).toEqual([]);
  });
});

describe('finding the program that checks the streams', () => {
  it('finds the check and its child, but not a shell that only names the script', () => {
    const script = '/repositories/run-my-day/check.ts';
    const programs = [
      { pid: 30, parentPid: 1, groupId: 30, command: `node /bin/tsx ${script} PATH=/bin` },
      { pid: 31, parentPid: 30, groupId: 30, command: `/bin/node --import tsx ${script}` },
      { pid: 32, parentPid: 1, groupId: 32, command: `/bin/zsh -c cat ${script}` },
    ];

    expect(findScriptPrograms(programs, script)).toEqual([30, 31]);
  });
});
