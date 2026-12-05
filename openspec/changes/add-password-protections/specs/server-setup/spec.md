# Spec Delta

## Purpose

Lets the person who runs the server choose between the one-user setup and the many-user setup with one setting.

## ADDED Requirements

### Requirement: Choose the server setup

The server SHALL read the server setup from one required setting, with the value `one-user` or `many-user`.

#### Scenario: One-user setup

- **WHEN** the server starts with the setting `one-user`
- **THEN** the server runs with the one-user setup

#### Scenario: Many-user setup

- **WHEN** the server starts with the setting `many-user`
- **THEN** the server runs with the many-user setup

#### Scenario: Missing setting

- **WHEN** the server starts without the setting
- **THEN** the server reports the missing setting and does not start

#### Scenario: Unknown value

- **WHEN** the server starts with a value other than `one-user` or `many-user`
- **THEN** the server reports the value and does not start
