export class DatabaseRoleError extends Error {
  constructor(connectedRole: string, expectedRole: string) {
    super(
      `The server connected to the database as the role "${connectedRole}", but ` +
        `it must connect as the role "${expectedRole}", a role without superuser or BYPASSRLS. ` +
        'Set DATABASE_APP_USER and DATABASE_APP_PASSWORD to the login of the app role.'
    );
    this.name = 'DatabaseRoleError';
  }
}
