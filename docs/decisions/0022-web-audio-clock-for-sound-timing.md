# DR-0022: Web Audio Clock for Sound Timing

**Status:** Accepted  
**Date:** 2026-11-27  
**Revised:** 2026-12-05  
**Spike:** passed on 2026-11-29, tag `spike/dr-0022-web-tested`

## Context and Problem Statement

The first sound of each step must play on time, within the limit that the non-functional requirements set, with no drift over a run. Chrome checks the timers of a hidden tab only once per second, or only once per minute after the tab has been hidden and silent for a while. How are sounds timed?

## Considered Options

- Each sound scheduled ahead on the Web Audio clock by a timer loop with a lookahead window
- Each sound started directly by a timer

## Decision Outcome

Chosen option: "Each sound scheduled ahead on the Web Audio clock by a timer loop with a lookahead window", because the Web Audio clock plays each sound at its exact time, and a lookahead window longer than the throttled timer interval of a hidden tab schedules each sound before it is due.

### Consequences

- Good, because in the spike, every scheduled sound in a hidden tab played with the same fixed delay from its start mark, with no drift.
- Bad, because the spike hid the tab for less time than intensive throttling needs, so the once-per-minute case is not yet tested.
- Bad, because an AudioContext created before a user gesture starts suspended, so a user gesture, such as pressing Start, starts the AudioContext.
- Bad, because each sound must exist before it is scheduled, so announcements are generated ahead of time (DR-0088).

## Pros and Cons of the Options

### Each sound scheduled ahead on the Web Audio clock by a timer loop with a lookahead window

- Good, because the Web Audio clock schedules playback to the sample.

### Each sound started directly by a timer

- Bad, because a hidden tab's timers are checked only once per second, or once per minute under intensive throttling.

## Assumptions

None.

## Sources

### [AudioBufferSourceNode: start() method - MDN](https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode/start)

Retrieved 2026-11-27.

- A sound is scheduled ahead on the Web Audio clock.

  > The time, in seconds, at which the sound should begin to play, in the same time coordinate system used by the AudioContext.

### [Web Audio API specification](https://webaudio.github.io/web-audio-api/)

Retrieved 2026-11-27.

- The Web Audio clock schedules playback to the sample.

  > Sample-accurate scheduled sound playback

### [A tale of two clocks | web.dev](https://web.dev/articles/audio-scheduling)

Retrieved 2026-11-27.

- A timer loop schedules sounds ahead on the Web Audio clock.

  > The Web Audio API exposes access to the audio subsystem's hardware clock.
  >
  > A good place to start is probably 100ms of "lookahead" time, with intervals set to 25ms.

### [Heavy throttling of chained JS timers beginning in Chrome 88](https://developer.chrome.com/blog/timer-throttling-in-chrome-88)

Retrieved 2026-11-27.

- Chrome checks the timers of a hidden tab once per second.

  > The browser will check timers in this group once per second.

- Under intensive throttling, Chrome checks the timers of a hidden tab once per minute. Intensive throttling needs a tab that has been hidden and silent for a while.

  > In this case, the browser will check timers in this group once per minute.

  > The page has been hidden for more than 5 minutes.

  > The page has been silent for at least 30 seconds.

### [Autoplay policy in Chrome](https://developer.chrome.com/blog/autoplay)

Retrieved 2026-11-27.

- An AudioContext created before a user gesture starts suspended.

  > If an AudioContext is created before the document receives a user gesture, it will be created in the "suspended" state, and you will need to call resume() after the user gesture.
