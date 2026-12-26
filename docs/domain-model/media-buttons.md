# Media buttons

The buttons on your earbuds, on the lock screen, and in the notification control a routine while it runs. They do the same as the buttons on the run screen. This works in Chrome on an Android phone.

## Choosing what a button does

Settings has a choice for each of five media buttons. Each choice lists every action that a run has: mark the step done, pause or resume, pause for a set time, add time, skip the step, skip the whole task, stop the run, keep the screen on or off, and do nothing. Add time and pause for a set time each have a length, any positive length in seconds, minutes, or hours.

| Media button   | What it does at first |
| -------------- | --------------------- |
| Play/pause     | pause or resume       |
| Next track     | mark the step done    |
| Previous track | add 1 minute          |
| Fast forward   | skip the step         |
| Rewind         | do nothing            |

The choices are saved with your account, and every device uses them. Saving a choice needs a connection. A run without a connection uses the choices that the device loaded last. A new choice works from the next press, also during a run.

## Pressing a button

A button acts on the run as it is at the moment of the press. "Pause or resume" pauses a run that is running, and resumes a paused run. "Pause for a set time" starts its length, also during a pause. "Stop the run" stops the run at once, without the question that the Stop button on the run screen asks.

```text
Previous track adds 3 min, fast forward skips the step, the other buttons as at first
Morning routine: Shower 10 min, Stretch 5 min, Vitamins 1 min

07:00  the run starts                 -> Shower, 10:00 left
07:02  play/pause                     -> Shower is paused with 8:00 left
07:05  play/pause                     -> Shower goes on with 8:00 left
07:05  previous track                 -> Shower, 11:00 left
07:06  rewind                         -> nothing changes
07:09  next track                     -> Shower is done, Stretch starts
07:10  fast forward                   -> Stretch is skipped, Vitamins starts
```

## Keeping the buttons working

While a run goes, also during a pause, the app plays a sound that is too quiet to hear. The sound keeps the buttons working while the screen is off, and it pauses the music of other apps. The sound stops when the run ends.

You can start the music of another app again. That music then stops the quiet sound, and the run goes on. The buttons stop working once the screen is off.

After a reload, the browser allows no sound until you press something in the app. The buttons work again from that press.

## The notification

The notification and the lock screen show the current step, and below it the time and the routine. The time is the time left, the time over, or "Paused". A bar fills as the time of the step passes. A button that does nothing is left out of the notification, except play/pause, which the browser always shows. The notification goes away when the run ends.
