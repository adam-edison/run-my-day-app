import { createMusicPlayerSetup, noMusic } from './music-player-setup.helpers';
import { toPlaylistRequest, toSoundRequest } from './music-player-requests.helpers';
import type { MusicPlayerPorts } from './music-player.domain';

const silenced = { target: 'silent', actions: ['clearQueue', 'removeMusic'] } as const;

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
  trackChosen: { target: 'sounding', reenter: true, actions: ['releaseFromRun', 'goToChosen'] },
} as const;

const pauses = {
  pauseRequested: { target: 'paused', actions: ['pauseSound', 'savePlace'] },
  runPaused: { target: 'paused', actions: ['holdForRun', 'pauseSound', 'savePlace'] },
} as const;

const runEnded = { actions: ['releaseFromRun', 'savePlace'] } as const;

const playingSound = { target: 'playing', actions: ['recordPlaying', ...saved] } as const;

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
                  seekRequested: { actions: ['recordMove', 'savePlace'] },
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
                    { guard: 'isSaveDue', actions: ['recordMove', 'savePlace'] },
                    { actions: 'recordMove' },
                  ],
                  seekRequested: { actions: ['seekSound', 'recordMove', 'savePlace'] },
                  soundEnded: [
                    { guard: 'hasNext', target: 'sounding', reenter: true, actions: 'goToNext' },
                    silenced,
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
                  accessRefused: [
                    { guard: 'hasPlayed', target: 'held', actions: ['showNoAccess', ...saved] },
                    { target: 'silent', actions: ['showNoAccess', 'clearQueue', 'removeMusic'] },
                  ],
                  pageHidden: { actions: 'savePlace' },
                },
                states: {
                  starting: {
                    on: { ...pauses, soundPlaying: playingSound, soundPaused: 'paused' },
                  },
                  playing: { on: { ...pauses, soundPlaying: playingSound, soundPaused: 'paused' } },
                  paused: {
                    on: {
                      soundPlaying: playingSound,
                      fileUnplayable: { guard: 'hasNext', target: '#held', actions: 'dropTrack' },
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
                  nothingMatched: { target: 'idle', actions: 'showNoFiles' },
                  matchFailed: { target: 'idle', actions: 'showCatalogUnread' },
                },
              },
            },
          },
        },
      },
    },
  });
}
