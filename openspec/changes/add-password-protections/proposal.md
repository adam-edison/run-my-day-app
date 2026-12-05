# Proposal

Source: #131

## Why

The server accepts any password of 16 to 128 characters, including passwords from known data leaks. The server limits sign-in tries only for each client address, so many addresses can guess one account's password together.

## What Changes

- Add a required `SERVER_VISIBILITY` setting with the value `private` or `public`, as recorded in DR-0065. The setting has no default, and the server does not start without it.
- Every settings error ends with one line that says where to fix the settings.
- Refuse a password that appears in Have I Been Pwned's list of leaked passwords, at sign-up and at each password change.
- When the leaked-password check cannot run, a public server refuses the sign-up or password change, and a private server allows the sign-up or password change.
- Refuse sign-ins for an email after 5 failed sign-ins within 15 minutes, on private and public servers. A successful sign-in resets the count.
- Development, CI, and the browser tests run as private servers.

The sign-up limit for each visibility is out of scope. Issue #135 covers it.

## Capabilities

### New Capabilities

- `server-settings`: The setting that chooses a private or public server, and the line that says where to fix invalid settings.

### Modified Capabilities

- `email-sign-in`: The server refuses leaked passwords and limits failed sign-ins for each account.

## Impact

- `apps/server`: the new setting, the line after settings errors, the leaked-password check, and the limit for each account.
- `docs/settings.md`, `README.md`, `.env.schema`, and `.env.example`: the new setting.
- Doppler: the user deletes `SERVER_SETUP` and sets `SERVER_VISIBILITY` in each environment.
- `e2e`: the account helper uses a random password for each test.
- `self-hosting/tests`: the `.env` file that the tests write sets the visibility.
- `docs/architecture/threat-model.md`: the "Password guessing" and "Short password" rows.
