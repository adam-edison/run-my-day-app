# Tasks

## 1. Screens pull request: create account and sign in

- [x] 1.1 Add `better-auth` to `apps/app` at the server's version, add the client, and verify that the web build succeeds
- [x] 1.2 Add the create account screen, and verify with component tests for success, a server error, and an unreachable server
- [x] 1.3 Add the sign-in screen with a link to and from the create account screen, and verify with component tests for success, a server error, and an unreachable server
- [x] 1.4 Add end-to-end tests that create an account, sign in, use a wrong password, and use an email twice, and verify that they pass in Chromium
- [x] 1.5 Add password guessing and the server's existing sign-in and sign-up limits to `docs/architecture/threat-model.md`, and verify against the server's settings

## 2. Screens pull request: stay signed in

- [x] 2.1 Remember the sign-in on the web, and verify with a component test for each row of the table in `design.md`
- [x] 2.2 Show the home screen only to signed-in users and the sign-in screens only to signed-out users, and verify with end-to-end tests that open each address
- [x] 2.3 Make the existing web end-to-end tests that need the home screen sign in first, and verify that they pass
- [x] 2.4 Make the phone test expect the sign-in screen. The phone tests stay off until #82 and #83, so the phone test is not run
- [x] 2.5 Add end-to-end tests for a reload, an offline reload, and a session ended by the server, and verify that they pass
- [x] 2.6 Add the remembered sign-in to `docs/architecture/threat-model.md`, and verify that the row says the remembered sign-in has no secret

## 3. Screens pull request: sign out

- [x] 3.1 Add the sign-out button to the home screen, and verify with component tests for success and an unreachable server
- [x] 3.2 Add end-to-end tests for sign-out, a second signed-in device, and an offline sign-out, and verify that they pass
