# Proposal

Source: #111

## Why

Run My Day saves each user's data separately, but the app has no way to sign in. Saving tasks is the next feature, and the app must know the user first.

## What Changes

- Add a screen to create an account with a name, email, and password.
- Add a screen to sign in with email and password.
- Keep the user signed in after a reload and while offline.
- Show the sign-in screen when the server ends the session.
- Add a sign-out button that ends the session on this device only.

The change covers the web app. Issues #82 and #83 cover phone sign-in.

## Capabilities

### New Capabilities

- `email-sign-in`: Creating an account, signing in, staying signed in, and signing out with email and password.

### Modified Capabilities

None.

## Impact

- `apps/app`: new sign-in screens, and a new dependency on `better-auth`.
- `e2e`: the existing web tests sign in first. The phone tests expect the sign-in screen.
- `docs/architecture/threat-model.md`: new rows for sign-in.
- `apps/server`: a password needs at least 16 characters. The server already accepts email sign-up, sign-in, and sign-out.
