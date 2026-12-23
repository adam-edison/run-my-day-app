# Phone design

This folder holds the approved phone design of every screen (#162). It replaces every Android screen
in `docs/design/screens`. The desktop screens wait for #522.

## Folder contents

- `index.html` is a clickable mockup of the whole app. Open it in a browser and press anything.
  - The buttons beside the phone show the dark theme, a running routine, music, and offline.
  - They also show how pages look while loading, after a failure, with nothing in them, and with
    problems.
- `screenshots/` has one light and one dark picture of each screen, at 393 by 659 pixels.
- `tokens.json` has the colors of both themes, the corner radius, and the row height.

The mockup shows how the app looks and where each control is. `docs/domain-model/` decides what the
app does. The names, times, and numbers in the mockup are samples.

## Rules

### One question for each screen

- Each screen answers one question, and its details are one tap away.
- A row in a list shows its name and one more detail.
- The task page is different: it shows every field at the top, above the steps.
- Notes and comments have their own page. The Notes row on the task page shows how many comments
  there are.
- Home shows what runs now and what comes next. The whole day has its own page.

### Look

- Corners have a radius of 4 pixels. The top corners of a bottom sheet have 8, and a checkbox has 3.
- Nothing uses a pill shape.
- Lists go from edge to edge, without cards and without background glows.
- Every second row has a light stripe. Progress and Trophies have no stripes.
- A category header stays at the top of the list while its rows scroll.
- Color shows only what runs now, what is late, a priority, and the main button of a screen.
- The dark theme is neutral gray, and never black.

### Where things are

- The bottom bar has Home, Plan, the + button, Progress, and Music.
- Plan has Routines, Blocks, Tasks, and Notes.
- Progress has Progress, Reports, Trophies, History, and Metrics.
- Music has Library and Playlists. Library shows tracks, artists, albums, or genres.
- The + button adds a task, a routine, or a block from any page. The app then opens that list and
  highlights the new item.
- A page's less common actions are in its three-dot menu.
- Steps move by dragging. They have no up and down buttons.
