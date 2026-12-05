# email-sign-in Specification

## Purpose

Lets a user create an account, sign in, stay signed in, and sign out with email and password in the web app.

## Requirements

### Requirement: Create an account

The app SHALL create an account from a name, an email, and a password, and SHALL sign the new user in.

#### Scenario: New account

- **WHEN** a signed-out user enters a name, an unused email, and a password of 16 to 128 characters, and submits the form
- **THEN** the app shows the home screen

#### Scenario: Short password

- **WHEN** a user submits the form with a password of fewer than 16 characters
- **THEN** the app shows the server's error message and stays on the create account screen

#### Scenario: Email already used

- **WHEN** a user submits the form with an email that already has an account
- **THEN** the app shows the server's error message and stays on the create account screen

### Requirement: Sign in

The app SHALL sign a user in with the email and password of an existing account.

#### Scenario: Correct password

- **WHEN** a signed-out user submits the correct email and password
- **THEN** the app shows the home screen

#### Scenario: Wrong password

- **WHEN** a user submits a wrong password
- **THEN** the app shows the server's error message and stays on the sign-in screen

### Requirement: Report an unreachable server

`[new]` The app SHALL tell the user when a sign-up, sign-in, or sign-out request cannot reach the server.

#### Scenario: Sign-in while offline

- **WHEN** a signed-out user submits the sign-in form with no connection
- **THEN** the app shows "The server cannot be reached" and stays on the sign-in screen

#### Scenario: New account with no answer

- **WHEN** the server does not answer a sign-up request
- **THEN** the app shows "The server cannot be reached. Your account may already exist. Try again. If the email is already used, sign in instead."

### Requirement: Check and send a form

The app SHALL send a form only when every field has a value, and SHALL send one request at a time.

#### Scenario: Empty fields

- **WHEN** a user submits a form with empty fields
- **THEN** the app shows the labels of the empty fields and sends no request

#### Scenario: Second press

- **WHEN** a user submits a form while its first request is running
- **THEN** the app sends no second request

#### Scenario: Switch screens during a request

- **WHEN** a user switches between the sign-in and create account screens while a request is running
- **THEN** the app sends no request from the second screen until the first request ends

#### Scenario: Retry

- **WHEN** a user submits a form again after an error
- **THEN** the app removes the old error while the new request is running

#### Scenario: Browser window shorter than the form

- **WHEN** the form is taller than the browser window
- **THEN** the user can scroll to every field and button

### Requirement: Show sign-in to signed-out users

The app SHALL show the sign-in screen to a signed-out user, and SHALL let the user move between the sign-in and create account screens.

#### Scenario: Signed-out user opens the home address

- **WHEN** a signed-out user opens the home address (`/`)
- **THEN** the app shows the sign-in screen

#### Scenario: Signed-in user opens the sign-in address

- **WHEN** a signed-in user opens the sign-in address (`/sign-in`)
- **THEN** the app shows the home screen

### Requirement: Stay signed in

The app SHALL keep a user signed in after a reload and while offline.

#### Scenario: Reload

- **WHEN** a signed-in user reloads the page
- **THEN** the app shows the home screen

#### Scenario: Reload while offline

- **WHEN** a signed-in user loses the connection and reloads the page
- **THEN** the app shows the home screen

### Requirement: Return to sign-in when the session ends

The app SHALL show the sign-in screen when the server reports that the session has ended.

#### Scenario: Session ended while the app was offline

- **WHEN** the server ends a session while the app is offline, and the connection returns
- **THEN** the app shows the sign-in screen

### Requirement: Sign out on this device

The app SHALL let a signed-in user sign out, and SHALL end only the session on that device.

#### Scenario: Sign out

- **WHEN** a signed-in user presses "Sign out"
- **THEN** the app shows the sign-in screen, and a reload still shows the sign-in screen

#### Scenario: Other device

- **WHEN** a user is signed in on two devices and signs out on one
- **THEN** the other device stays signed in

#### Scenario: Sign out while offline

- **WHEN** a signed-in user presses "Sign out" with no connection
- **THEN** the app shows "The server cannot be reached" and the user stays signed in
