import { createMusicPlayerSetup, noMusic } from './music-player-setup.helpers';
import { toPlaylistRequest, toSoundRequest } from './music-player-requests.helpers';
import type { MusicPlayerPorts } from './music-player.domain';

const silenced = { target: 'silent', actions: ['clearQueue', 'removeMusic'] } as const;

const fileGone = ['forgetFile', 'showFileMissing'] as const;

const saved = ['saveTracks', 'recordSavedTracks', 'savePlace'] as const;

const trackChoices = {
  nextRequested: [
    {
      guard: 'hasNext',
      target: 'sounding',
      reenter: true,
      actions: ['releaseFromRun', 'goToNext'],
    },
    silenced,
  ],
  previousRequested: {
    target: 'sounding',
    reenter: true,
    actions: ['releaseFromRun', 'goToPrevious'],
  },
} as const;

const pauses = {
  pauseRequested: { target: 'paused', actions: ['pauseSound', 'releaseFromRun', ...saved] },
  runPaused: { target: 'paused', actions: ['holdForRun', 'pauseSound', ...saved] },
} as const;

const runEnded = { guard: 'isHeldByRun', actions: ['releaseFromRun', ...saved] } as const;

const playingSound = {
  target: 'playing',
  actions: ['recordPlaying', 'restoreFile', ...saved],
} as const;

const pausedSound = { target: 'paused', actions: saved } as const;

export function createMusicPlayerMachine(ports: MusicPlayerPorts) {
  return createMusicPlayerSetup(ports).createMachine({
    id: 'musicPlayer',
    context: noMusic,
    initial: 'closed',
    states: {
      closed: { on: { opened: 'open' } },
      open: {
        type: 'parallel',
        on: {
          closed: { target: 'closed', actions: 'reset' },
          messageClosed: { actions: 'closeMessage' },
        },
        states: {
          music: {
            initial: 'restoring',
            on: {
              tracksRequested: {
                target: '.sounding',
                actions: 'recordLibraryTracks',
              },
              queueReady: { target: '.sounding', actions: 'recordPlaylistTracks' },
            },
            states: {
              restoring: {
                invoke: { src: 'readMusic' },
                on: {
                  musicRead: [
                    { guard: 'hasSavedTrack', target: 'held', actions: 'restoreMusic' },
                    { target: 'silent' },
                  ],
                },
              },
              silent: {},
              held: {
                id: 'held',
                on: {
                  ...trackChoices,
                  runEnded,
                  playRequested: { target: 'sounding', actions: 'releaseFromRun' },
                  runResumed: {
                    guard: 'isHeldByRun',
                    target: 'sounding',
                    actions: 'releaseFromRun',
                  },
                  seekRequested: { actions: ['recordMove', ...saved] },
                },
              },
              sounding: {
                invoke: {
                  id: 'sound',
                  src: 'playSound',
                  input: ({ context }) => toSoundRequest(context),
                },
                initial: 'starting',
                on: {
                  ...trackChoices,
                  runEnded,
                  soundMoved: [
                    {
                      guard: 'isPlayDue',
                      actions: ['recordHeardPart', 'recordPlay', 'closeCount', ...saved],
                    },
                    { guard: 'isSaveDue', actions: ['recordHeardPart', ...saved] },
                    { actions: 'recordHeardPart' },
                  ],
                  soundJumped: { actions: 'recordMove' },
                  seekRequested: { actions: ['seekSound', 'recordMove', ...saved] },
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
                    { guard: 'hasNext', target: 'sounding', reenter: true, actions: 'dropTrack' },
                    {
                      guard: 'hasNothingPlayed',
                      target: 'silent',
                      actions: ['showNothingPlays', 'clearQueue', 'removeMusic'],
                    },
                    silenced,
                  ],
                  fileGone: [
                    {
                      guard: 'hasNext',
                      target: 'sounding',
                      reenter: true,
                      actions: [...fileGone, 'dropTrack'],
                    },
                    { ...silenced, actions: [...fileGone, ...silenced.actions] },
                  ],
                  accessRefused: [
                    { guard: 'isKept', target: 'held', actions: ['showNoAccess', ...saved] },
                    { target: 'silent', actions: ['showNoAccess', 'clearQueue', 'removeMusic'] },
                  ],
                  pageHidden: { actions: saved },
                },
                states: {
                  starting: {
                    on: { ...pauses, soundPlaying: playingSound, soundPaused: pausedSound },
                  },
                  playing: {
                    on: { ...pauses, soundPlaying: playingSound, soundPaused: pausedSound },
                  },
                  paused: {
                    on: {
                      soundPlaying: playingSound,
                      soundEnded: {},
                      fileUnplayable: {
                        guard: 'hasNext',
                        target: '#held',
                        actions: ['dropTrack', ...saved],
                      },
                      fileGone: {
                        guard: 'hasNext',
                        target: '#held',
                        actions: [...fileGone, 'dropTrack', ...saved],
                      },
                      playRequested: {
                        target: 'starting',
                        actions: ['releaseFromRun', 'resumeSound'],
                      },
                      runResumed: {
                        guard: 'isHeldByRun',
                        target: 'starting',
                        actions: ['releaseFromRun', 'resumeSound'],
                      },
                    },
                  },
                },
              },
            },
          },
          request: {
            initial: 'idle',
            on: {
              playlistRequested: [
                { guard: 'hasNoPlaces', target: '.idle', actions: 'showEmptyPlaylist' },
                { target: '.matching', actions: 'recordRequest' },
              ],
              tracksRequested: '.idle',
            },
            states: {
              idle: {},
              matching: {
                invoke: {
                  src: 'matchPlaylist',
                  input: ({ context }) => toPlaylistRequest(context),
                },
                on: {
                  queueReady: 'idle',
                  matchFailed: { target: 'idle', actions: 'showMatchMessage' },
                },
              },
            },
          },
        },
      },
    },
  });
}
