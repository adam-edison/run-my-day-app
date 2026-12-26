import { describe, expect, it } from 'vitest';

import { findFolderOverlap } from '../../src/music-library/folder-overlap';
import {
  createComparedFolderFake,
  createFolderHandleFake,
} from '../_fakes/music-library/folder-handle.fake';

describe('overlapping folders when the browser cannot compare them', () => {
  it('finds "Rock" two levels inside the listed folder "Music"', async () => {
    const rock = { 'song.mp3': { size: 500, lastModified: 1 } };
    const picked = createFolderHandleFake('Rock', rock);
    const listed = createFolderHandleFake('Music', { Albums: { Rock: rock } });

    expect(await findFolderOverlap(picked, listed)).toBe('inside');
  });

  it('finds the listed folder "Rock" inside the picked folder "Music"', async () => {
    const rock = { 'song.mp3': { size: 500, lastModified: 1 } };
    const picked = createFolderHandleFake('Music', { Rock: rock });
    const listed = createFolderHandleFake('Rock', rock);

    expect(await findFolderOverlap(picked, listed)).toBe('contains');
  });

  it('finds that the picked folder is the listed folder', async () => {
    const rock = { 'song.mp3': { size: 500, lastModified: 1 } };
    const picked = createFolderHandleFake('Rock', rock);
    const listed = createFolderHandleFake('Rock', rock);

    expect(await findFolderOverlap(picked, listed)).toBe('same');
  });

  it('accepts another folder named "Rock" whose song has a different size', async () => {
    const picked = createFolderHandleFake('Rock', { 'song.mp3': { size: 900, lastModified: 1 } });
    const listed = createFolderHandleFake('Music', {
      Rock: { 'song.mp3': { size: 500, lastModified: 1 } },
    });

    expect(await findFolderOverlap(picked, listed)).toBe('none');
  });

  it('accepts a folder that has the same subfolder names but different songs inside them', async () => {
    const picked = createFolderHandleFake('Music', {
      Albums: { 'one.mp3': { size: 500, lastModified: 1 } },
    });
    const listed = createFolderHandleFake('Music', {
      Albums: { 'two.mp3': { size: 700, lastModified: 2 } },
    });

    expect(await findFolderOverlap(picked, listed)).toBe('none');
  });

  it('accepts an empty folder that has the name of an empty listed subfolder', async () => {
    const picked = createFolderHandleFake('New', {});
    const listed = createFolderHandleFake('Music', { New: {} });

    expect(await findFolderOverlap(picked, listed)).toBe('none');
  });
});

describe('overlapping folders when the browser can compare them', () => {
  it.each([
    { pickedPath: 'Music', listedPath: 'Music', overlap: 'same' },
    { pickedPath: 'Music/Rock', listedPath: 'Music', overlap: 'inside' },
    { pickedPath: 'Music', listedPath: 'Music/Rock', overlap: 'contains' },
    { pickedPath: 'Podcasts', listedPath: 'Music', overlap: 'none' },
  ])(
    'answers "$overlap" for the picked folder "$pickedPath" and the listed folder "$listedPath"',
    async ({ pickedPath, listedPath, overlap }) => {
      const picked = createComparedFolderFake(pickedPath);
      const listed = createComparedFolderFake(listedPath);

      expect(await findFolderOverlap(picked, listed)).toBe(overlap);
    }
  );
});
