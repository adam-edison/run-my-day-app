# Spec Delta

## Purpose

Lets the person who runs the server choose the server visibility with one setting, and shows where to fix each setting that has a problem.

## ADDED Requirements

### Requirement: Choose the server visibility

The server SHALL read the server visibility from one required setting, `SERVER_VISIBILITY`, with the value `private` or `public`. The setting SHALL have no default value.

#### Scenario: Private server

- **WHEN** the server starts with the setting `private`
- **THEN** the server runs as a private server

#### Scenario: Public server

- **WHEN** the server starts with the setting `public`
- **THEN** the server runs as a public server

#### Scenario: Missing setting

- **WHEN** the server starts without the setting
- **THEN** the server reports the missing setting and does not start

#### Scenario: Unknown value

- **WHEN** the server starts with a value other than `private` or `public`
- **THEN** the server reports the value and does not start

### Requirement: Explain where to fix invalid settings

When a setting is missing or invalid, the server SHALL report each setting with a problem, followed by one line that says where to fix the settings.

#### Scenario: Missing server visibility

- **WHEN** the server starts without `SERVER_VISIBILITY`
- **THEN** the error names `SERVER_VISIBILITY` and its allowed values, and ends with the line that says where to fix the settings

#### Scenario: Missing setting that Varlock checks

- **WHEN** the server starts without `BETTER_AUTH_SECRET`
- **THEN** the server prints Varlock's report, which names `BETTER_AUTH_SECRET`, followed by the line that says where to fix the settings, and does not start
