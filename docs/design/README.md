# KIV-259 look and feel

> The approved phone design is in [`phone/`](phone/README.md). It replaces every Android screen in this
> folder. The rest of this page now describes the desktop design only, until #522 redesigns it. Where
> the two disagree about a phone screen, `phone/` is right.

KIV-259 picks the look and feel of Kivaro in Claude Design, the design tool of claude.ai. The
folder contains the final screens of the design session, the design tokens, and the decisions.

- The mockups use the product name Run My Day, because KIV-342 renames the product before the beta.

Open `index.html` in a browser to see every screen. Each card in `index.html` opens the screen as a
standalone page.

The [live canvas in Claude Design](https://claude.ai/artifact/EHmTeq6Naa1LVwN7JoLs2C) shows a note
with the decisions next to each screen.

The page where the developer runs hand tests has its own approved design in
[`hand-test-page/`](hand-test-page/index.html) (#732). It is not part of the app.

## Folder contents

- `index.html` shows a gallery of every screen, grouped by page.
- `screens/` contains one standalone HTML page for each screen.
  - Most screens come in a desktop size of 1440 pixels wide and an Android size of 412 by 915
    pixels.
  - The pages for an Android sheet or an Android sub-page do not have a desktop version.
  - Each screen comes in the light theme and the dark theme.
  - Each page loads the Outfit font from Google Fonts.
- `screenshots/` contains one WebP image for each page in `screens/`.
  - The export ran without access to Google Fonts. The images therefore show a fallback font
    instead of Outfit.
  - The desktop Home images and all Progress images were made later, and show Outfit.
- `tokens/theme.css` contains the shadcn variables of the look in the format of
  `apps/web/src/index.css`.
  - KIV-349 copies the variables into `apps/web/src/index.css`.
  - The file adds a `--new-badge` color for the dot on a new trophy.
- `tokens/tokens.json` contains the same colors, plus the font, corner radius, spacing, and control
  heights.
  - KIV-260 reads the values for the Android app.

## Screens

| Page           | Screens                                                                    |
| -------------- | -------------------------------------------------------------------------- |
| Full product   | Home, routine run with 7 and 40 steps, Progress, History, Reports, Tasks   |
| Full product   | Library, Settings, Sign-in                                                 |
| Routines       | Routine list with saved searches, filter builder                           |
| Blocks         | Block with items, alternation editor                                       |
| Routine editor | Steps, step settings, routine settings, music picker, metric picker        |
| Trophies       | Trophy grid, trophy details                                                |
| Playlists      | Playlist with rules, Android playlist page                                 |
| Report builder | New report with a live preview                                             |

## Decisions

### Look

- The light theme uses warm honey colors.
  - The page background is `#FBF7EF`, the cards are `#FFFDF8`, and the accent is `#E2A33B`.
- The dark theme uses a dark warm gray page with lighter cards and a gold accent.
  - The page background is `#22211E`, the cards are `#393834`, and the accent is `#DEBE73`.
  - The dark theme draws each panel with one solid fill color, without a glow of its own.
  - Behind the panels, the dark page background has grey-white glows in the same places as the light theme's honey glows, like moonlight to its sunlight.
- Text and controls use the Outfit font.
- Cards have a corner radius of 28 pixels. Rows have a corner radius of 12 pixels.
- Buttons, inputs, switches, and segmented controls use a pill shape.
- Secondary buttons have a thin outline.

### Navigation

- Both apps share four areas: Home, Plan, Progress, and Music.
  - The desktop app shows the areas in a sidebar on the left, with an icon and a label for each
    area.
  - The Android app shows the areas in the bar at the bottom.
- The pages of an area show as tabs at the top of the page, with the same icons in both apps.
  - The tab of the current page contains the count of the page, such as `Routines 34`.
- A sub-page, such as the routine editor, shows a back button instead of the tabs.
- Plan contains Routines, Blocks, and Tasks.
- Progress contains Progress, Reports, Trophies, and History.
- Music contains Library and Playlists.

### Screens

- Each number appears in one place on a screen.
- The run screen shows the timer as a water level without a caption.
- The run controls use three rows.
  - The first row shows `Done`. `Done` is the only filled button on the run screen.
  - The second row shows `Pause` on the left and `Skip` on the right.
  - The third row shows `+1 min`.
  - The arrow of `+1 min` opens `+5`, `+10`, and `+20` minutes.
- Home shows the whole day as a timeline.
  - Missed steps offer `Run now`, `Make a task`, and `Dismiss`.
- History and the task screens show a `skipped` or `missed` pill on the row instead of a line
  through the text.
- A task row has three lines of a fixed height, and each detail has a fixed place.
  - The first line shows the title and the priority.
  - The second line shows the due date, or `No due date`, and the steps with the total time.
  - The third line shows the repeat, or `Doesn't repeat`, and when the repeat ends.
  - An overdue due date shows in a red pill.
- The task editor shows the same details as rows, and also shows when a recurring task was last done.
- Habits show how often the user met each habit. Habits do not show a streak.
- A block does not have a schedule. A block runs with each calendar event that has the exact name of
  the block.
- The routine list offers saved searches and a filter builder with And and Or groups.
  - `All` is always the first saved search.
- Trophies use illustrated medals for goals and level shields for progressions.
  - An orange dot marks each new trophy.
- The top bar shows the connection state left of the account button.
  - While the app connects, the top bar shows `Connecting…` with a spinning icon.
  - While the app is offline, the top bar shows an `Offline` pill with a crossed-out cloud icon.
  - An orange dot on the `Offline` pill marks a reason the user has not seen yet.
  - Pressing the pill opens a popover titled `Offline` with one line for each current reason.
  - Online shows nothing.

## Open questions for KIV-349 and KIV-260

- The desktop report builder screens show `Save report` and `Cancel` buttons. The Android report
  builder screens show a `Save` button.
  - The "Forms save each change" rule of the kivaro-implementation skill does not allow a Save
    button.
  - Decide whether the report builder saves each field change at once, or whether a new report
    needs an exception to the rule.
- `tokens/theme.css` sets `--chart-1` only. The design does not pick the colors of `--chart-2` to
  `--chart-5`.
- The proposals below come from the design session and do not have a ticket:
  - The `Runs on its own` step setting and the `Waiting` card on Home
  - The `plays during Morning routine` line on a playlist
