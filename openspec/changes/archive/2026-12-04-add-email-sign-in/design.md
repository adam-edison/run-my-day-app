# Design

## Context

- The server already serves Better Auth under `/api/auth`, with sessions that last 365 days. The session cookie cannot be read by the app's own code.
- The app has one route, the home screen, and no Better Auth client.
- The service worker opens the app while offline. An end-to-end test covers opening the app offline.
- Better Auth's docs do not describe offline use. The points below about offline behavior come from reading the installed source code.

## Goals / Non-Goals

**Goals:**

- Screens built from React Native components.

**Non-Goals:**

- Google sign-in (#113), password reset, and email verification.
- Phone sign-in (#82 and #83).
- Deleting local data on sign-out. The app stores no user data yet.

## Decisions

### Use Better Auth's React client and its `useSession` hook

The client uses the server origin that the API client already uses. The `useSession` hook runs a session validity check when the app starts, when the window gets focus, and when the connection returns. A request that returns an error does not throw. A request that cannot reach the server throws, so each form catches that failure and shows "The server cannot be reached". The create account form adds that the account may already exist, because the server can create the account before its answer is lost.

Alternative: kivaro's own client and TanStack Query. DR-0020 rejects TanStack Query.

### Remember that this device is signed in

A session validity check is the app's request that asks the server whether this browser's session is still valid.

On the web, the app saves a remembered sign-in in `localStorage`. The remembered sign-in says that this device signed in, or that the last session validity check found a session. The remembered sign-in contains no password, token, or user data. The remembered sign-in decides only which screen opens. The server still checks the session on each request.

| The session validity check finds               | App does                                                                       |
| ---------------------------------------------- | ------------------------------------------------------------------------------ |
| A session, with no error                       | Shows the home screen and remembers the sign-in                                |
| No session, with no error or with a 401        | Shows the sign-in screen and removes the remembered sign-in                    |
| Still checking, or the server is not reachable | Shows the home screen when a sign-in is remembered, or else the sign-in screen |

A successful sign-in or new account also remembers the sign-in. The home screen then opens even when the session validity check after the sign-in fails.

A signed-out form stays on screen during a later session validity check, so the user's typed text is kept.

The remembered sign-in is read and written in a web file and a phone file with the same functions. The phone file remembers no sign-in until #82 and #83.

Alternative: expo-sqlite, which DR-0016 sets for client storage. Tasks offline (#127) adds expo-sqlite and moves the remembered sign-in there. Adding it here would delay sign-in for one saved value.

### Choose screens with Expo Router's protected routes

`Stack.Protected` shows the home route to signed-in users, and the sign-in and create account routes to signed-out users. Expo recommends this pattern. It is not a security check. The server checks each request.

### Adapt kivaro's forms

The forms use React Native `TextInput` with autofill hints. Pressing Enter in the last field submits the form. The forms leave out kivaro's branding, password visibility button, and sign-out on all devices.

### Sign out through the server first

The app removes the remembered sign-in only after the server confirms. The app's code cannot delete the session cookie, so an offline sign-out would not end the session.

## Risks / Trade-offs

- [A user with a session but no remembered sign-in sees the sign-in screen for a moment at startup] → The session validity check then shows the home screen.
- [After sign-out, a later session validity check may fail and leave the old session in the `useSession` hook] → The sign-out code reloads the app at the sign-in screen after the server confirms and the remembered sign-in is removed. The reload also clears everything the app keeps in memory.
- [Better Auth's `useSession` hook may change in an update] → End-to-end tests cover reload, offline, and session end.
- [The Better Auth client has not been tried in the Expo web build] → Task 1.1 builds the web app before any other work.
