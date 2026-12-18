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
