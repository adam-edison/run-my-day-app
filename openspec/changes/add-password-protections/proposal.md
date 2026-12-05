# Proposal

Source: #131

## Why

The server accepts any password of 16 to 128 characters, including passwords from known data leaks. The server limits sign-in tries only for each client address, so many addresses can guess one account's password together.

## What Changes

- Add a required `SERVER_SETUP` setting with the value `one-user` or `many-user`, as recorded in DR-0065. The server does not start without the setting.
- Refuse a password that appears in Have I Been Pwned's list of leaked passwords, at sign-up and at each password change.
- When the leaked-password check cannot run, the many-user setup refuses the sign-up or password change, and the one-user setup allows the sign-up or password change.
- Refuse sign-ins for an email after 5 failed sign-ins within 15 minutes, in both setups. A successful sign-in resets the count.
- Development, CI, and the browser tests use the one-user setup.

The sign-up limit for each setup is out of scope. Issue #135 covers it.

## Capabilities

### New Capabilities

- `server-setup`: The setting that chooses the one-user or many-user server setup.

### Modified Capabilities

- `email-sign-in`: The server refuses leaked passwords and limits failed sign-ins for each account.

## Impact

- `apps/server`: the new setting, the leaked-password check, and the limit for each account.
- `docs/settings.md`, `README.md`, `.env.schema`, and `.env.example`: the new setting.
- Doppler: the user adds `SERVER_SETUP` to each environment.
- `e2e`: the account helper uses a random password for each test.
- `docs/architecture/threat-model.md`: the "Password guessing" and "Short password" rows.
