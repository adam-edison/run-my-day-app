import { describe, expect, it, vi } from 'vitest';

import { MemorySpeechStore, toVoiceThatLeaves } from '../_fixtures/speech-preparation/fake-speech';
import { startPreparation } from '../_fixtures/speech-preparation/speech-preparation-actor';

const LIMIT_BYTES = 400_000_000;

describe('the space limit of the prepared announcements', () => {
  it('stops when the next announcement does not fit, and keeps the ones before it', async () => {
    const voice = toVoiceThatLeaves(2500);
    const speechStore = new MemorySpeechStore();
    const texts = ['Dishes', 'Shower', 'Squats', 'Tea'];
    const { readState } = startPreparation({ voice, speechStore }, texts, 400);

    await vi.waitFor(() => expect(readState().isSpaceFull).toBe(true));

    expect([...speechStore.lengths.keys()]).toEqual(['Dishes', 'Shower']);
    expect(voice.spokenTexts).toEqual(['Dishes', 'Shower', 'Squats']);
    expect(readState()).toMatchObject({ preparedCount: 2, textCount: 4, isPrepared: true });
    expect(readState().usedBytes).toBe(LIMIT_BYTES - 2500 + 2 * 1244);
  });

  it('makes room for a run that starts, and removes the speech that you need last', async () => {
    const voice = toVoiceThatLeaves(2500);
    const speechStore = new MemorySpeechStore({ Dishes: 600, Shower: 600 });
    const ports = { voice, speechStore };
    const { actor, readState } = startPreparation(ports, ['Dishes', 'Shower'], 400);
    await vi.waitFor(() => expect(readState().isPrepared).toBe(true));

    actor.send({ type: 'textsChanged', texts: ['Squats', 'Dishes', 'Shower'] });

    await vi.waitFor(() => expect(readState().isSpaceFull).toBe(true));
    expect([...speechStore.lengths.keys()]).toEqual(['Dishes', 'Squats']);
    expect(speechStore.mostBytes).toBeLessThanOrEqual(2500);
  });

  it('makes the removed speech of a weekly routine again once you need it first', async () => {
    const voice = toVoiceThatLeaves(5000);
    const speechStore = new MemorySpeechStore({ Dishes: 600, 'Water the plants': 1600 });
    const ports = { voice, speechStore };
    const { actor, readState } = startPreparation(ports, ['Dishes', 'Water the plants'], 400);
    await vi.waitFor(() => expect(readState().isPrepared).toBe(true));
    actor.send({ type: 'textsChanged', texts: ['Shower', 'Dishes', 'Water the plants'] });
    await vi.waitFor(() => expect(readState().isSpaceFull).toBe(true));
    const keptWithoutBlock = [...speechStore.lengths.keys()];

    actor.send({ type: 'textsChanged', texts: ['Water the plants', 'Dishes', 'Shower'] });

    await vi.waitFor(() => expect(readState().isSpaceFull).toBe(true));
    expect(keptWithoutBlock).toEqual(['Dishes', 'Shower']);
    expect([...speechStore.lengths.keys()]).toEqual(['Dishes', 'Water the plants']);
    expect(speechStore.mostBytes).toBeLessThanOrEqual(5000);
  });

  it('does not make the speech that did not fit again when another text changes', async () => {
    const voice = toVoiceThatLeaves(2500);
    const speechStore = new MemorySpeechStore();
    const ports = { voice, speechStore };
    const texts = ['Dishes', 'Shower', 'Squats', 'Tea'];
    const { actor, readState } = startPreparation(ports, texts, 400);
    await vi.waitFor(() => expect(readState().isSpaceFull).toBe(true));

    actor.send({ type: 'textsChanged', texts: ['Dishes', 'Shower', 'Squats', 'Coffee'] });
    await vi.waitFor(() => expect(readState().isSpaceFull).toBe(true));

    expect(voice.spokenTexts).toEqual(['Dishes', 'Shower', 'Squats']);
  });

  it('removes the speech that you need last right after you lower the limit', async () => {
    const voice = toVoiceThatLeaves(2500);
    const speechStore = new MemorySpeechStore({ Tea: 300, Dishes: 600, Shower: 600, Squats: 600 });
    const ports = { voice, speechStore };
    const texts = ['Dishes', 'Shower', 'Squats', 'Tea'];
    const { actor, readState } = startPreparation(ports, texts, 500);
    await vi.waitFor(() => expect(readState().preparedCount).toBe(4));

    actor.send({ type: 'spaceLimitChanged', spaceLimit: 400 });

    expect([...readState().lengths.keys()]).toEqual(['Dishes', 'Shower']);
    expect([...speechStore.lengths.keys()]).toEqual(['Dishes', 'Shower']);
    expect(readState().isSpaceFull).toBe(true);
  });

  it('removes speech for a lower limit while the voice downloads, and after the download failed', async () => {
    const voice = toVoiceThatLeaves(100_000_000);
    voice.isOnThisDevice = false;
    const longSpeech = 30_000_000;
    const speechStore = new MemorySpeechStore({
      Dishes: longSpeech,
      Shower: longSpeech,
      Squats: longSpeech,
      Tea: longSpeech,
    });
    const ports = { voice, speechStore };
    const texts = ['Dishes', 'Shower', 'Squats', 'Tea'];
    const { actor, readState } = startPreparation(ports, texts, 600);
    await vi.waitFor(() => expect(voice.openings).toHaveLength(1));

    actor.send({ type: 'spaceLimitChanged', spaceLimit: 500 });
    const keptDuringDownload = [...speechStore.lengths.keys()];
    voice.openings[0]?.reject(new Error('No connection'));
    await vi.waitFor(() => expect(readState().voice).toBe('failed'));
    actor.send({ type: 'spaceLimitChanged', spaceLimit: 400 });

    expect(keptDuringDownload).toEqual(['Dishes', 'Shower', 'Squats']);
    expect([...speechStore.lengths.keys()]).toEqual(['Dishes']);
  });

  it('stays below a lower limit that you choose while the app makes an announcement', async () => {
    const voice = toVoiceThatLeaves(1300);
    const speech = Promise.withResolvers<void>();
    voice.heldSpeech = speech.promise;
    const speechStore = new MemorySpeechStore({ Dishes: 600 });
    const { actor, readState } = startPreparation(
      { voice, speechStore },
      ['Dishes', 'Shower'],
      500
    );
    await vi.waitFor(() => expect(voice.spokenTexts).toEqual(['Shower']));

    actor.send({ type: 'spaceLimitChanged', spaceLimit: 400 });
    speech.resolve();

    await vi.waitFor(() => expect(readState().isSpaceFull).toBe(true));
    expect([...speechStore.lengths.keys()]).toEqual(['Dishes']);
    expect(speechStore.mostBytes).toBe(0);
  });

  it('makes the missing speech after you raise the limit', async () => {
    const voice = toVoiceThatLeaves(1300);
    const speechStore = new MemorySpeechStore();
    const ports = { voice, speechStore };
    const { actor, readState } = startPreparation(ports, ['Dishes', 'Shower'], 400);
    await vi.waitFor(() => expect(readState().isSpaceFull).toBe(true));

    actor.send({ type: 'spaceLimitChanged', spaceLimit: 500 });

    await vi.waitFor(() => expect(readState().preparedCount).toBe(2));
    await vi.waitFor(() => expect(readState().isPrepared).toBe(true));
    expect(readState().isSpaceFull).toBe(false);
  });

  it('removes the speech of an archived task right away, also while it makes other speech', async () => {
    const voice = toVoiceThatLeaves(10_000);
    voice.heldSpeech = new Promise(() => undefined);
    const speechStore = new MemorySpeechStore({ Dishes: 600 });
    const { actor, readState } = startPreparation(
      { voice, speechStore },
      ['Dishes', 'Shower'],
      400
    );
    await vi.waitFor(() => expect(voice.spokenTexts).toEqual(['Shower']));

    actor.send({ type: 'textsChanged', texts: ['Shower'] });

    expect(speechStore.lengths.size).toBe(0);
    expect(readState().usedBytes).toBe(LIMIT_BYTES - 10_000);
  });

  it('makes the speech of an archived task again after you undo the archive', async () => {
    const voice = toVoiceThatLeaves(10_000);
    const speechStore = new MemorySpeechStore({ Dishes: 600 });
    const { actor, readState } = startPreparation({ voice, speechStore }, ['Dishes'], 400);
    await vi.waitFor(() => expect(readState().isPrepared).toBe(true));
    actor.send({ type: 'textsChanged', texts: [] });
    expect(speechStore.lengths.size).toBe(0);

    actor.send({ type: 'textsChanged', texts: ['Dishes'] });

    await vi.waitFor(() => expect([...speechStore.lengths.keys()]).toEqual(['Dishes']));
  });
});
