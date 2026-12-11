# DR-0100: react-native-sortables and Move Buttons for Reordering Steps

**Status:** Accepted  
**Date:** 2026-12-11

## Context and Problem Statement

A task has an ordered list of steps, and the design shows a drag handle on each step. The client runs on the web, Android, and iOS through Expo, and accessibility rules require a way to reorder without dragging. How does the task editor reorder steps?

## Considered Options

- react-native-sortables, plus Move up and Move down buttons
- react-native-reorderable-list, plus Move up and Move down buttons
- react-native-draggable-flatlist, plus Move up and Move down buttons
- Move up and Move down buttons with no drag library

## Decision Outcome

Chosen option: "react-native-sortables, plus Move up and Move down buttons", because it matches the design's drag handle, supports the Reanimated and Gesture Handler versions that Expo installs, and is the most recently maintained of the three libraries.

### Consequences

- Good, because the buttons let a person reorder steps with a single tap, without dragging.
- Bad, because the client depends on three more libraries: react-native-sortables, Reanimated, and Gesture Handler.
- Bad, because no source confirms official web support, so dragging on the web rests on the project's own tests.

## Pros and Cons of the Options

### react-native-sortables, plus Move up and Move down buttons

- Good, because it supports Reanimated 3 and 4, and Gesture Handler 2 and 3.
- Good, because it states that it works with Expo.
- Good, because its latest release is from September 2026, and its recent releases fix web bugs.
- Bad, because its documentation does not state web support.

### react-native-reorderable-list, plus Move up and Move down buttons

- Good, because it is a virtualized list, so long step lists stay fast.
- Bad, because it states a minimum Reanimated version of 3.12, and it does not state support for Reanimated 4.
- Bad, because its documentation does not state web support.

### react-native-draggable-flatlist, plus Move up and Move down buttons

- Bad, because an open issue reports that dragging does nothing on the web with Reanimated 4, even in the library's own examples.

### Move up and Move down buttons with no drag library

- Good, because it adds no dependency.
- Bad, because it does not match the design's drag handle.

## Assumptions

- Dragging with react-native-sortables works on the web in the Expo web build. Not found in official sources as of 2026-12-11.

## Sources

### [Understanding Success Criterion 2.5.7: Dragging Movements | WAI | W3C](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements)

Retrieved 2026-12-11.

- Accessibility rules require a way to reorder without dragging.

  > All functionality that uses a dragging movement for operation can be achieved by a single pointer without dragging, unless dragging is essential or the functionality is determined by the user agent and not modified by the author.

### [react-native-sortables README](https://github.com/MatiPl01/react-native-sortables)

Retrieved 2026-12-11.

- react-native-sortables supports Reanimated 3 and 4, and Gesture Handler 2 and 3.

  > react-native-reanimated (version 3.x, 4.x)

  > react-native-gesture-handler (version 2.x, 3.x)

- react-native-sortables states that it works with Expo.

  > **Expo** compatible

### [react-native-sortables releases](https://github.com/MatiPl01/react-native-sortables/releases)

Retrieved 2026-12-11.

- The latest release is from September 2026.

  > 1.10.1 (2026-09-26)

- Recent releases fix web bugs.

  > allow scrolling the ScrollView from draggable items on web

### [react-native-reorderable-list README](https://github.com/omahili/react-native-reorderable-list)

Retrieved 2026-12-11.

- react-native-reorderable-list states a minimum Reanimated version of 3.12.

  > React Native Reanimated >=3.12.0

### [Drag & Drop - no longer working on Web, issue #612](https://github.com/computerjazz/react-native-draggable-flatlist/issues/612)

Retrieved 2026-12-11.

- An open issue reports that dragging does nothing on the web with Reanimated 4, even in the library's own examples.

  > this demo rendered correctly, but upon attempting to drag objects, nothing happened.

  > Reanimated version: 4.1.3
