import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PageReturnClient } from '../../../src/device-data/api/page-return.client.web';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('return to the page in the browser', () => {
  it('tells the app about the return only when the timers of the page run again', () => {
    const page = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    vi.stubGlobal('document', page);
    const states: string[] = [];
    new PageReturnClient().start();
    page.addEventListener('visibilitychange', () => states.push(page.visibilityState));

    page.dispatchEvent(new Event('visibilitychange'));
    const statesBeforeTimers = [...states];
    vi.runAllTimers();

    expect(statesBeforeTimers).toEqual([]);
    expect(states).toEqual(['visible']);
  });

  it('tells the app right away that the page is hidden', () => {
    const page = Object.assign(new EventTarget(), { visibilityState: 'hidden' });
    vi.stubGlobal('document', page);
    const states: string[] = [];
    new PageReturnClient().start();
    page.addEventListener('visibilitychange', () => states.push(page.visibilityState));

    page.dispatchEvent(new Event('visibilitychange'));

    expect(states).toEqual(['hidden']);
  });

  it('does not tell the app about a return when the page is hidden again before its timers run', () => {
    const page = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    vi.stubGlobal('document', page);
    const states: string[] = [];
    new PageReturnClient().start();
    page.addEventListener('visibilitychange', () => states.push(page.visibilityState));

    page.dispatchEvent(new Event('visibilitychange'));
    page.visibilityState = 'hidden';
    page.dispatchEvent(new Event('visibilitychange'));
    vi.runAllTimers();

    expect(states).toEqual(['hidden']);
  });

  it('tells the app about every return, one time each', () => {
    const page = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    vi.stubGlobal('document', page);
    const states: string[] = [];
    new PageReturnClient().start();
    page.addEventListener('visibilitychange', () => states.push(page.visibilityState));

    page.dispatchEvent(new Event('visibilitychange'));
    vi.runAllTimers();
    page.visibilityState = 'hidden';
    page.dispatchEvent(new Event('visibilitychange'));
    page.visibilityState = 'visible';
    page.dispatchEvent(new Event('visibilitychange'));
    vi.runAllTimers();

    expect(states).toEqual(['visible', 'hidden', 'visible']);
  });

  it('holds nothing after it is stopped', () => {
    const page = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    vi.stubGlobal('document', page);
    const states: string[] = [];
    const stop = new PageReturnClient().start();
    page.addEventListener('visibilitychange', () => states.push(page.visibilityState));

    stop();
    page.dispatchEvent(new Event('visibilitychange'));

    expect(states).toEqual(['visible']);
  });
});
