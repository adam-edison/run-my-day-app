import { not, stateIn } from 'xstate';

import { toMusicRequest } from './music-player-requests.helpers';
import type { MusicContextInput } from './music-player.domain';

const silenced = { target: 'silent', actions: ['clearQueue', 'removeMusic'] } as const;

const fileGone = ['forgetFile', 'showFileMissing'] as const;

export const saved = ['saveTracks', 'recordSavedTracks', 'savePlace'] as const;

export const trackChoices = {
  nextRequested: [
    {
      guard: 'hasNext',
      target: 'sounding',
      reenter: true,
      actions: ['recordPlayWish', 'goToNext'],
    },
    silenced,
  ],
  previousRequested: {
    target: 'sounding',
    reenter: true,
    actions: ['recordPlayWish', 'goToPrevious'],
  },
} as const;

export const voices = {
  voiceStarted: { actions: 'recordVoice' },
  voiceEnded: { actions: 'forgetVoice' },
} as const;

export const soundChanges = {
  voiceStarted: { actions: ['recordVoice', 'holdSound'] },
  voiceEnded: { actions: ['releaseSound', 'forgetVoice'] },
  pauseRequested: { target: 'paused', actions: ['pauseSound', 'recordPauseWish', ...saved] },
  sleepStarted: {
    guard: 'isOwnMusic',
    target: 'paused',
    actions: ['pauseSound', 'keepOwnMusicOff', 'saveOwnPlace'],
  },
  runMusicChanged: {
    guard: 'isMusicStopped',
    target: 'paused',
    actions: ['followRunMusic', 'holdForRun', 'pauseSound', ...saved],
  },
} as const;

export const refused = { guard: 'isOwnMusicSilenced', actions: 'showRunPlaying' } as const;

export const refusedChoices = {
  nextRequested: [refused, ...trackChoices.nextRequested],
  previousRequested: [refused, trackChoices.previousRequested],
} as const;

export const switched = ['saveSwitch', 'followRunMusic'] as const;

export const playingSound = {
  target: 'playing',
  actions: ['recordPlaying', 'restoreFile', ...saved],
} as const;

export const pausedSound = { target: 'paused', actions: ['recordPauseWish', ...saved] } as const;

export const soundEnds = {
  soundEnded: [
    {
      guard: 'hasNext',
      target: 'sounding',
      reenter: true,
      actions: ['recordPlayAtEnd', 'goToNext'],
    },
    { ...silenced, actions: ['recordPlayAtEnd', ...silenced.actions] },
  ],
  fileUnplayable: [
    {
      guard: 'hasOther',
      target: 'sounding',
      reenter: true,
      actions: 'dropTrack',
    },
    {
      guard: 'hasNothingPlayed',
      target: 'silent',
      actions: ['showNothingPlays', 'clearQueue', 'removeMusic'],
    },
    silenced,
  ],
  fileGone: [
    {
      guard: 'hasOther',
      target: 'sounding',
      reenter: true,
      actions: [...fileGone, 'dropTrack'],
    },
    { ...silenced, actions: [...fileGone, ...silenced.actions] },
  ],
} as const;

export const pausedChoices = {
  voiceEnded: { actions: ['releasePausedSound', 'forgetVoice'] },
  nextRequested: refused,
  previousRequested: refused,
  soundPlaying: playingSound,
  soundEnded: {},
  fileUnplayable: {
    guard: 'hasOther',
    target: '#held',
    actions: ['dropTrack', ...saved],
  },
  fileGone: {
    guard: 'hasOther',
    target: '#held',
    actions: [...fileGone, 'dropTrack', ...saved],
  },
  playRequested: [refused, { target: 'starting', actions: ['recordPlayWish', 'resumeSound'] }],
  runMusicChanged: {
    guard: 'isMusicStarted',
    target: 'starting',
    actions: ['followRunMusic', 'releaseFromRun', 'resumeSound'],
  },
} as const;

export const requestState = {
  initial: 'idle',
  on: {
    playlistRequested: [
      { guard: 'isRunPlaying', actions: 'showRunPlaying' },
      { guard: 'hasNoPlaces', target: '.idle', actions: 'showEmptyPlaylist' },
      { target: '.matching', actions: 'recordRequest' },
    ],
    tracksRequested: { guard: not('isRunPlaying'), target: '.idle' },
    runMusicChanged: [
      { guard: stateIn('#restoring') },
      { guard: 'isLayerRequested', target: '.matching' },
      { guard: 'isSwitched', target: '.idle' },
      { guard: 'isOwnRequestOver', target: '.idle' },
    ],
  },
  states: {
    idle: {},
    matching: {
      invoke: {
        src: 'matchPlaylist',
        input: ({ context }: MusicContextInput) => toMusicRequest(context),
      },
      on: {
        queueReady: 'idle',
        matchFailed: { target: 'idle', actions: 'showMatchMessage' },
      },
    },
  },
} as const;
