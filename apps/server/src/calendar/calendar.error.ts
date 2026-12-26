export class CalendarNotConfiguredError extends Error {
  constructor() {
    super('Google Calendar settings are missing');
    this.name = 'CalendarNotConfiguredError';
  }
}

export class GoogleRequestError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'GoogleRequestError';
  }
}

export class ExpiredConnectionAttemptError extends Error {
  constructor(options?: ErrorOptions) {
    super('The Google Calendar connection attempt is unknown or expired', options);
    this.name = 'ExpiredConnectionAttemptError';
  }
}

export class GoogleGrantRejectedError extends Error {
  constructor(options?: ErrorOptions) {
    super('Google no longer accepts the stored Google Calendar grant', options);
    this.name = 'GoogleGrantRejectedError';
  }
}

export class ChannelRefusedError extends Error {
  constructor(options?: ErrorOptions) {
    super('The channel token of a calendar notification is missing or wrong', options);
    this.name = 'ChannelRefusedError';
  }
}

export class BlocksCalendarMissingError extends Error {
  constructor() {
    super('The chosen calendar is not in the Google calendar list');
    this.name = 'BlocksCalendarMissingError';
  }
}

export class CalendarNotReadError extends Error {
  constructor() {
    super('Google Calendar could not be read');
    this.name = 'CalendarNotReadError';
  }
}

export class StoredTokenUnreadableError extends Error {
  constructor(options?: ErrorOptions) {
    super('The stored Google Calendar token could not be decrypted', options);
    this.name = 'StoredTokenUnreadableError';
  }
}

export class GoogleClientRefusedError extends Error {
  constructor() {
    super("Google refused the server's Google client ID or secret");
    this.name = 'GoogleClientRefusedError';
  }
}
