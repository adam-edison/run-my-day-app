# DR-0105: Phone Layout First, Desktop Layout in Alpha 2

**Status:** Accepted  
**Date:** 2026-12-16

## Context and Problem Statement

Run My Day runs on phones and in desktop browsers from one Expo codebase. Until Beta, the only user is the developer, and routines run on the phone. Building and hand testing a phone layout and a desktop layout for every screen doubles the layout work. Which screen widths do layouts target before Alpha 2?

## Considered Options

- Phone layout first, desktop layout in Alpha 2
- Phone and desktop layouts for every screen from the start
- One phone layout at every width, with only the navigation adapting

## Decision Outcome

Chosen option: "Phone layout first, desktop layout in Alpha 2", because each new screen then needs one layout and one hand test size until Alpha 2.

### Consequences

- Good, because new screens, layout checks, and hand tests use one phone size until Alpha 2.
- Good, because the desktop layout adds panes and a sidebar around the same screens, so the phone screens carry over.
- Bad, because the desktop layouts already built are no longer built or tested, so they can break until Alpha 2.
- Bad, because a desktop browser shows wasted space or broken desktop screens until Alpha 2.
- Bad, because Alpha 2 starts by repairing or rebuilding the desktop layouts of every screen.

## Pros and Cons of the Options

### Phone layout first, desktop layout in Alpha 2

- Good, because Android's list-detail layout keeps the same list and detail screens and places them side by side on wide windows.

### Phone and desktop layouts for every screen from the start

- Bad, because every screen needs two designs, two layout checks, and two hand test sizes.

### One phone layout at every width, with only the navigation adapting

- Bad, because data-dense screens such as History and Reports stay narrow on desktop.

## Assumptions

- Adding the desktop layout in Alpha 2 needs no changes to the phone screens' structure.

## Sources

### [Canonical layouts | Android Developers](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts)

Retrieved 2026-12-16.

- Wide windows show the list and the detail side by side.

  > The layout divides the app window into two side-by-side panes: one for the list, one for the detail.

- Narrower windows show the list or the detail, not both.

  > Medium- and compact-width displays show either the list or the detail, depending on user interaction with the app.
