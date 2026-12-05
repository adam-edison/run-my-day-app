# Spec Delta

## ADDED Requirements

### Requirement: Refuse leaked passwords

The server SHALL refuse a password that appears in Have I Been Pwned's list of leaked passwords, at sign-up and at each password change.

#### Scenario: Leaked password at sign-up

- **WHEN** a user submits the create account form with a password from the leaked-password list
- **THEN** the app shows the server's error message and stays on the create account screen

#### Scenario: Leaked password at a password change

- **WHEN** a signed-in user changes the password to a password from the leaked-password list
- **THEN** the server refuses the change and keeps the old password

#### Scenario: Password not in the list

- **WHEN** a user signs up with a password that is not in the leaked-password list
- **THEN** the server creates the account

### Requirement: Handle a leaked-password check that cannot run

When the leaked-password check cannot run, the server SHALL refuse the sign-up or password change in the many-user setup, and SHALL allow the sign-up or password change in the one-user setup.

#### Scenario: Many-user setup

- **WHEN** the leaked-password check cannot run during a sign-up on a server with the many-user setup
- **THEN** the server refuses the sign-up

#### Scenario: One-user setup

- **WHEN** the leaked-password check cannot run during a sign-up on a server with the one-user setup
- **THEN** the server creates the account

### Requirement: Limit sign-in tries for each account

The server SHALL refuse sign-ins for an email when 5 sign-in tries for that email arrived in the last 15 minutes with no successful sign-in, in both server setups. A try counts when it arrives, before the server checks the password, and stops counting 15 minutes after it arrives. The server SHALL keep the counts in memory, so a server restart starts each count over.

#### Scenario: Sixth try

- **WHEN** a client submits a 6th sign-in for an email within 15 minutes of the first of 5 failed sign-ins for that email
- **THEN** the server refuses the sign-in with "Too many sign-in tries. Try again later.", even with the correct password

#### Scenario: Many client addresses

- **WHEN** 5 failed sign-ins for one email come from 5 different client addresses within 15 minutes
- **THEN** the server refuses the next sign-in for that email from any client address

#### Scenario: Email with no account

- **WHEN** a client submits 6 sign-ins within 15 minutes for an email that has no account
- **THEN** the server refuses the 6th sign-in with the same message as for an email that has an account

#### Scenario: Successful sign-in resets the count

- **WHEN** a user signs in with the correct password after 4 failed sign-ins
- **THEN** the server signs the user in, and the next failed sign-in counts as the first

#### Scenario: Overlapping sign-ins

- **WHEN** 10 client addresses each send a sign-in with a wrong password for one email at the same time
- **THEN** at most 5 sign-ins get the wrong-password answer, and the rest get "Too many sign-in tries. Try again later."

#### Scenario: Server restart

- **WHEN** the server restarts after 5 failed sign-ins for an email
- **THEN** the server accepts a sign-in with the correct password for that email

#### Scenario: Tries spread across 15 minutes

- **WHEN** a client submits 1 failed sign-in for an email at minute 0, 4 failed sign-ins at minute 14, and a sign-in with a wrong password at minute 15
- **THEN** the server checks the password of the sign-in at minute 15, and refuses each further sign-in for that email until minute 29

#### Scenario: Window ends

- **WHEN** 15 minutes have passed since the first of the 5 failed sign-ins for an email
- **THEN** the server accepts a sign-in with the correct password
