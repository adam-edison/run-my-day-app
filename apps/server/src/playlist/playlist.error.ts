export class PlaylistNotFoundError extends Error {
  constructor() {
    super('Playlist not found');
    this.name = 'PlaylistNotFoundError';
  }
}

export class PlaylistArchivedError extends Error {
  constructor() {
    super('An archived playlist cannot be edited until it is restored.');
    this.name = 'PlaylistArchivedError';
  }
}
