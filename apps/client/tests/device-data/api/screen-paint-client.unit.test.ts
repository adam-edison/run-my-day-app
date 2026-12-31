import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ScreenPaintClient } from '../../../src/device-data/api/screen-paint.client.web';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('wait for the screen in the browser', () => {
  it('ends only after the browser shows the next picture of the screen', async () => {
    const page = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    const frames: (() => void)[] = [];
    vi.stubGlobal('document', page);
    vi.stubGlobal('requestAnimationFrame', (frame: () => void) => frames.push(frame));
    const events: string[] = [];

    void new ScreenPaintClient().whenPainted().then(() => events.push('the wait ends'));
    await vi.advanceTimersByTimeAsync(50);
    events.push('the browser shows the picture');
    frames.forEach(frame => frame());
    await vi.advanceTimersByTimeAsync(1);

    expect(events).toEqual(['the browser shows the picture', 'the wait ends']);
  });

  it('does not wait on a hidden page, because the browser shows nothing there', async () => {
    const page = Object.assign(new EventTarget(), { visibilityState: 'hidden' });
    vi.stubGlobal('document', page);
    const events: string[] = [];

    void new ScreenPaintClient().whenPainted().then(() => events.push('the wait ends'));
    await vi.advanceTimersByTimeAsync(0);

    expect(events).toEqual(['the wait ends']);
  });

  it('ends at once when the page becomes hidden during the wait', async () => {
    const page = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    vi.stubGlobal('document', page);
    vi.stubGlobal('requestAnimationFrame', () => 1);
    const events: string[] = [];

    void new ScreenPaintClient().whenPainted().then(() => events.push('the wait ends'));
    page.visibilityState = 'hidden';
    page.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(0);

    expect(events).toEqual(['the wait ends']);
  });

  it('ends after 0.2 seconds when the browser shows no picture', async () => {
    const page = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    vi.stubGlobal('document', page);
    vi.stubGlobal('requestAnimationFrame', () => 1);
    const events: string[] = [];

    void new ScreenPaintClient().whenPainted().then(() => events.push('the wait ends'));
    await vi.advanceTimersByTimeAsync(199);
    const eventsBefore = [...events];
    await vi.advanceTimersByTimeAsync(1);

    expect(eventsBefore).toEqual([]);
    expect(events).toEqual(['the wait ends']);
  });

  it('lets the browser handle a press between two saves, and keeps their order', async () => {
    const page = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    vi.stubGlobal('document', page);
    vi.stubGlobal('requestAnimationFrame', (frame: () => void) => setTimeout(frame, 16));
    const events: string[] = [];
    const screen = new ScreenPaintClient();

    void screen.whenPainted().then(() => {
      events.push('first save');
      setTimeout(() => events.push('press'), 0);
    });
    void screen.whenPainted().then(() => events.push('second save'));
    await vi.advanceTimersByTimeAsync(50);

    expect(events).toEqual(['first save', 'press', 'second save']);
  });

  it('lets a list wait until the saves before it are finished, and waits for nothing without a save', async () => {
    const page = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    vi.stubGlobal('document', page);
    vi.stubGlobal('requestAnimationFrame', (frame: () => void) => setTimeout(frame, 16));
    const events: string[] = [];
    const screen = new ScreenPaintClient();

    await screen.whenSaved();
    events.push('list without a save');
    void screen.whenPainted().then(() => events.push('first save'));
    void screen.whenPainted().then(() => events.push('second save'));
    void screen.whenSaved().then(() => events.push('list'));
    await vi.advanceTimersByTimeAsync(100);

    expect(events).toEqual(['list without a save', 'first save', 'second save', 'list']);
  });

  it('starts all lists that wait for the same save together, before the browser handles a press', async () => {
    const page = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    vi.stubGlobal('document', page);
    vi.stubGlobal('requestAnimationFrame', (frame: () => void) => setTimeout(frame, 16));
    const events: string[] = [];
    const screen = new ScreenPaintClient();

    void screen.whenPainted().then(() => events.push('save'));
    void screen.whenSaved().then(() => {
      events.push('tasks');
      setTimeout(() => events.push('press'), 0);
    });
    void screen.whenSaved().then(() => events.push('views'));
    await vi.advanceTimersByTimeAsync(100);

    expect(events).toEqual(['save', 'tasks', 'views', 'press']);
  });
});
