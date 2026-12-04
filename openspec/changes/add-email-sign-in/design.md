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

### Use Better Auth's React client and its session hook

The client uses the server origin that the API client already uses. The session hook checks the session when the app starts, when the window gets focus, and when the connection returns. A request that returns an error does not throw. A request that cannot reach the server throws, so each form catches that failure and shows "The server cannot be reached". The create account form adds that the account may already exist, because the server can create the account before its answer is lost.

Alternative: kivaro's own client and TanStack Query. DR-0020 rejects TanStack Query.

### Save that this device is signed in

On the web, the app saves one mark in `localStorage`. The mark says that this device is signed in. The mark contains no password, token, or user data. The mark decides only which screen opens. The server still checks the session on each request.

| Session hook reports                           | App does                                                    |
| ---------------------------------------------- | ----------------------------------------------------------- |
| A session, with no error                       | Shows the home screen and remembers the sign-in             |
| No session, with no error or with a 401        | Shows the sign-in screen and removes the mark               |
| Still checking, or the server is not reachable | Shows the home screen when the mark exists, or else sign-in |

A successful sign-in or new account also remembers the sign-in. The home screen then opens even when the session validity check after the sign-in fails.

A signed-out form stays on screen during a repeat check, so the user's typed text is kept.

The mark is read and written in a web file and a phone file with the same functions. The phone file keeps no mark until #82 and #83.

Alternative: expo-sqlite, which DR-0016 sets for client storage. Tasks offline (#127) adds expo-sqlite and moves the remembered sign-in there. Adding it here would delay sign-in for one saved value.

### Choose screens with Expo Router's protected routes

`Stack.Protected` shows the home route to signed-in users, and the sign-in and create account routes to signed-out users. Expo recommends this pattern. It is not a security check. The server checks each request.

### Adapt kivaro's forms

The forms use React Native `TextInput` with autofill hints. Pressing Enter in the last field submits the form. The forms leave out kivaro's branding, password visibility button, and sign-out on all devices.

### Sign out through the server first

The app removes the mark only after the server confirms. The app's code cannot delete the session cookie, so an offline sign-out would not end the session.

## Risks / Trade-offs

- [A user with a session but no mark sees the sign-in screen for a moment at startup] → The check then shows the home screen.
- [After sign-out, the repeat session check may fail and leave the old session in the hook] → The sign-out code reloads the app after the server confirms and the mark is removed.
- [Better Auth's session hook may change in an update] → End-to-end tests cover reload, offline, and session end.
- [The Better Auth client has not been tried in the Expo web build] → Task 1.1 builds the web app before any other work.
