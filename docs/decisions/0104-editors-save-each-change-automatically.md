# DR-0104: Editors Save Each Change Automatically

**Status:** Accepted  
**Date:** 2026-12-12

## Context and Problem Statement

The task and routine editors keep changes on screen until a Save button sends them, so closing the app or a crash before saving loses work. Each device already stores each change with an outbox entry as it is made (DR-0017). How do editors keep a person's changes?

## Considered Options

- Save each change automatically, with no Save button
- Save each change automatically, and keep a Save button
- Keep the Save button, and keep each unsaved draft on the device

## Decision Outcome

Chosen option: "Save each change automatically, with no Save button", because no change is lost when a person forgets to save, closes the app, or the device fails.

### Consequences

- Good, because each editor shows whether its changes are saved, so a person sees that nothing is lost.
- Good, because each change is stored as it is made, the same way the device storage and its outbox work.
- Good, because consecutive saves of one item record one activity log event, so the log stays readable and keeps its expected size.
- Bad, because a change that breaks a rule, such as an empty title, cannot save, so the editor holds it and shows why until it is fixed.
- Bad, because editing sends more save requests than one Save at the end.
- Bad, because undo lasts only while the editor is open, so an older change is restored from the activity log instead.

## Pros and Cons of the Options

### Save each change automatically, with no Save button

- Good, because a person never has to remember to save.
- Bad, because some people feel less in control without a Save button.

### Save each change automatically, and keep a Save button

- Good, because a Save button can reassure people who expect one.
- Bad, because two controls do the same thing.

### Keep the Save button, and keep each unsaved draft on the device

- Good, because a crash loses no draft.
- Bad, because a person must still remember to save before a change reaches the other devices.

## Assumptions

- Removing a Save button lowers some people's sense of control unless the app shows what happened to their data. Not found in official sources as of 2026-12-12.

## Sources

### [File management | Apple Developer Documentation](https://developer.apple.com/design/human-interface-guidelines/file-management)

Retrieved 2026-12-12.

- An app that does not save automatically must show that a document has unsaved changes.

  > When autosaving is off, make sure people know when a document has unsaved changes.
