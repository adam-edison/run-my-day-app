import { createMusicPlayerSetup } from './music-player-setup.helpers';
import { noMusic } from './run-music-change.helpers';
import { toSoundRequest } from './music-player-requests.helpers';
import {
  pausedChoices,
  pausedSound,
  playingSound,
  refused,
  refusedChoices,
  requestState,
  saved,
  soundChanges,
  soundEnds,
  switched,
  trackChoices,
  voices,
} from './music-player-transitions.helpers';
import type { MusicPlayerPorts } from './music-player.domain';

export function createMusicPlayerMachine(ports: MusicPlayerPorts) {
  return createMusicPlayerSetup(ports).createMachine({
    id: 'musicPlayer',
    context: noMusic,
    initial: 'closed',
    states: {
      closed: { on: { ...voices, opened: 'open', runMusicChanged: { actions: 'keepRunMusic' } } },
      open: {
        type: 'parallel',
        on: {
          ...voices,
          closed: { target: 'closed', actions: 'reset' },
          messageClosed: { actions: 'closeMessage' },
        },
        states: {
          music: {
            initial: 'restoring',
            on: {
              tracksRequested: [
                { guard: 'isRunPlaying', actions: 'showRunPlaying' },
                { target: '.sounding', actions: 'recordLibraryTracks' },
              ],
              queueReady: [
                {
                  guard: 'isLoadedSilently',
                  target: '.held',
                  actions: ['recordPlaylistTracks', ...saved],
                },
                { target: '.sounding', actions: 'recordPlaylistTracks' },
              ],
              sleepStarted: { actions: ['keepOwnMusicOff', 'saveOwnPlace'] },
              runMusicChanged: [
                { guard: 'isSwitchedToSound', target: '.sounding', actions: switched },
                { guard: 'isSwitchedToHeld', target: '.held', actions: switched },
                { guard: 'isSwitched', target: '.silent', actions: switched },
                { actions: 'followRunMusic' },
              ],
            },
            states: {
              restoring: {
                id: 'restoring',
                invoke: { src: 'readMusic' },
                on: {
                  runMusicChanged: { actions: 'keepRunMusic' },
                  musicRead: [
                    {
                      guard: 'hasSavedTrack',
                      target: 'held',
                      actions: ['restoreMusic', 'raiseKeptRunMusic'],
                    },
                    { target: 'silent', actions: ['restoreMusic', 'raiseKeptRunMusic'] },
                  ],
                },
              },
              silent: {},
              held: {
                id: 'held',
                on: {
                  ...refusedChoices,
                  playRequested: [refused, { target: 'sounding', actions: 'recordPlayWish' }],
                  runMusicChanged: {
                    guard: 'isMusicStarted',
                    target: 'sounding',
                    actions: ['followRunMusic', 'releaseFromRun'],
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
                  ...soundEnds,
                  accessRefused: [
                    {
                      guard: 'isKept',
                      target: 'held',
                      actions: ['showNoAccess', 'recordPauseWish', ...saved],
                    },
                    { target: 'silent', actions: ['showNoAccess', 'clearQueue', 'removeMusic'] },
                  ],
                  pageHidden: { actions: saved },
                },
                states: {
                  starting: {
                    entry: 'holdSound',
                    on: { ...soundChanges, soundPlaying: playingSound, soundPaused: pausedSound },
                  },
                  playing: {
                    on: { ...soundChanges, soundPlaying: playingSound, soundPaused: pausedSound },
                  },
                  paused: { on: pausedChoices },
                },
              },
            },
          },
          request: requestState,
        },
      },
    },
  });
}
