import { afterEach, describe, expect, it, vi } from 'vitest';

import { FakeVoice, MemorySpeechStore } from '../_fixtures/speech-preparation/fake-speech';
import { startPreparation } from '../_fixtures/speech-preparation/speech-preparation-actor';

afterEach(() => {
  vi.useRealTimers();
});

describe('preparation of speech', () => {
  it('downloads the voice on a new device, and shows how much is downloaded', async () => {
    const voice = new FakeVoice();
    const { readState } = startPreparation({ voice, speechStore: new MemorySpeechStore() }, []);
    await vi.waitFor(() => expect(voice.openings).toHaveLength(1));

    voice.report({ loadedBytes: 130, totalBytes: 326 });

    expect(readState()).toMatchObject({
      voice: 'downloading',
      download: { loadedBytes: 130, totalBytes: 326 },
    });
  });

  it('counts the downloaded part of the voice in the used space', async () => {
    const voice = new FakeVoice();
    const speechStore = new MemorySpeechStore({ Dishes: 600 });
    const { readState } = startPreparation({ voice, speechStore }, ['Dishes']);
    await vi.waitFor(() => expect(voice.openings).toHaveLength(1));

    voice.report({ loadedBytes: 140_000_000, totalBytes: 350_000_000 });

    expect(readState()).toMatchObject({ voiceBytes: 140_000_000, usedBytes: 140_001_244 });
  });

  it('counts the files that a failed download left on the device in the used space', async () => {
    const voice = new FakeVoice();
    const speechStore = new MemorySpeechStore();
    const { readState } = startPreparation({ voice, speechStore }, []);
    await vi.waitFor(() => expect(voice.openings).toHaveLength(1));
    voice.isOnThisDevice = true;

    voice.openings[0]?.reject(new Error('No connection'));

    await vi.waitFor(() => expect(readState().voice).toBe('failed'));
    expect(readState().usedBytes).toBe(350_000_000);
  });

  it('is not prepared while the voice downloads, and counts the announcements to prepare', async () => {
    const voice = new FakeVoice();
    const speechStore = new MemorySpeechStore();
    const { readState } = startPreparation({ voice, speechStore }, ['Dishes', 'Shower']);

    await vi.waitFor(() => expect(readState().voice).toBe('downloading'));

    expect(readState()).toMatchObject({ preparedCount: 0, textCount: 2, isPrepared: false });
  });

  it('says that the voice is ready after the download', async () => {
    const voice = new FakeVoice();
    const { readState } = startPreparation({ voice, speechStore: new MemorySpeechStore() }, []);
    await vi.waitFor(() => expect(voice.openings).toHaveLength(1));

    voice.openings[0]?.resolve();

    await vi.waitFor(() => expect(readState().voice).toBe('ready'));
    expect(readState().download).toBeNull();
  });

  it('says that a download failed, and downloads again after "Try again"', async () => {
    const voice = new FakeVoice();
    const speechStore = new MemorySpeechStore();
    const { actor, readState } = startPreparation({ voice, speechStore }, []);
    await vi.waitFor(() => expect(voice.openings).toHaveLength(1));
    voice.openings[0]?.reject(new Error('No connection'));
    await vi.waitFor(() => expect(readState().voice).toBe('failed'));

    actor.send({ type: 'retried' });
    await vi.waitFor(() => expect(voice.openings).toHaveLength(2));
    voice.openings[1]?.resolve();

    await vi.waitFor(() => expect(readState().voice).toBe('ready'));
  });

  it('says that a voice on the device could not start, and starts it after "Try again"', async () => {
    const voice = new FakeVoice();
    voice.isOnThisDevice = true;
    voice.isStartRefused = true;
    const speechStore = new MemorySpeechStore({ Dishes: 900 });
    const { actor, readState } = startPreparation({ voice, speechStore }, ['Dishes', 'Shower']);
    await vi.waitFor(() => expect(readState().voice).toBe('startFailed'));
    expect(readState()).toMatchObject({ preparedCount: 1, textCount: 2 });

    voice.isStartRefused = false;
    actor.send({ type: 'retried' });

    expect(readState().voice).toBe('ready');
    await vi.waitFor(() => expect(readState().preparedCount).toBe(2));
  });

  it('prepares each text in its order, and counts the prepared ones', async () => {
    const voice = new FakeVoice();
    voice.isOnThisDevice = true;
    const speechStore = new MemorySpeechStore();
    const texts = ['Morning routine', 'Make bed', 'Shower'];
    const { readState } = startPreparation({ voice, speechStore }, texts);

    await vi.waitFor(() => expect(readState().preparedCount).toBe(3));

    expect(voice.spokenTexts).toEqual(texts);
    expect(readState()).toMatchObject({ textCount: 3, isPrepared: true });
    expect([...speechStore.lengths.keys()]).toEqual(texts);
  });

  it('does not open the voice when every text was prepared earlier', async () => {
    const voice = new FakeVoice();
    voice.isOnThisDevice = true;
    const speechStore = new MemorySpeechStore({ Shower: 900 });
    const { readState } = startPreparation({ voice, speechStore }, ['Shower']);

    await vi.waitFor(() => expect(readState().voice).toBe('ready'));

    expect(readState().preparedCount).toBe(1);
    expect(voice.isOpen).toBe(false);
    expect(voice.spokenTexts).toEqual([]);
  });

  it('prepares the texts of a run that starts before the texts that were waiting', async () => {
    const voice = new FakeVoice();
    voice.isOnThisDevice = true;
    const speech = Promise.withResolvers<void>();
    voice.heldSpeech = speech.promise;
    const ports = { voice, speechStore: new MemorySpeechStore() };
    const { actor, readState } = startPreparation(ports, ['Dishes', 'Laundry', 'Squats']);
    await vi.waitFor(() => expect(voice.spokenTexts).toEqual(['Dishes']));

    actor.send({ type: 'textsChanged', texts: ['Squats', 'Dishes', 'Laundry'] });
    speech.resolve();
    await vi.waitFor(() => expect(readState().preparedCount).toBe(3));

    expect(voice.spokenTexts).toEqual(['Dishes', 'Squats', 'Laundry']);
  });

  it('removes the speech of a text that no longer exists, and prepares its new text', async () => {
    const voice = new FakeVoice();
    voice.isOnThisDevice = true;
    const speechStore = new MemorySpeechStore({ Shower: 1200 });
    const ports = { voice, speechStore };
    const { actor, readState } = startPreparation(ports, ['Shower']);
    await vi.waitFor(() => expect(readState().preparedCount).toBe(1));

    actor.send({ type: 'textsChanged', texts: ['Bath'] });

    await vi.waitFor(() => expect([...speechStore.lengths.keys()]).toEqual(['Bath']));
    await vi.waitFor(() => expect([...readState().lengths.keys()]).toEqual(['Bath']));
  });

  it('goes on with the next text when one cannot be spoken', async () => {
    const voice = new FakeVoice();
    voice.isOnThisDevice = true;
    voice.refusedTexts.add('🏋️');
    const speechStore = new MemorySpeechStore();
    const { readState } = startPreparation({ voice, speechStore }, ['🏋️', 'Shower']);

    await vi.waitFor(() => expect(readState().isPrepared).toBe(true));
    await vi.waitFor(() => expect(readState().preparedCount).toBe(1));

    expect(voice.spokenTexts).toEqual(['🏋️', 'Shower']);
  });

  it('closes the voice after one minute with nothing to prepare', async () => {
    vi.useFakeTimers();
    const voice = new FakeVoice();
    voice.isOnThisDevice = true;
    const ports = { voice, speechStore: new MemorySpeechStore() };
    const { readState } = startPreparation(ports, ['Shower']);
    await vi.waitFor(() => expect(readState().preparedCount).toBe(1));
    expect(voice.isOpen).toBe(true);

    vi.advanceTimersByTime(60_000);

    expect(voice.isOpen).toBe(false);
  });

  it('closes the voice and forgets the texts when the app closes', async () => {
    const voice = new FakeVoice();
    voice.isOnThisDevice = true;
    const ports = { voice, speechStore: new MemorySpeechStore() };
    const { actor, readState } = startPreparation(ports, ['Shower']);
    await vi.waitFor(() => expect(readState().preparedCount).toBe(1));

    actor.send({ type: 'closed' });

    expect(voice.isOpen).toBe(false);
    expect(readState()).toMatchObject({ voice: 'checking', textCount: 0 });
  });
});
