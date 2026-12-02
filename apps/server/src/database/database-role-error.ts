export class DatabaseRoleError extends Error {
  constructor(expectedRole: string) {
    super(
      `The server must connect to the database as the role "${expectedRole}", a role without superuser or BYPASSRLS. Check DATABASE_APP_USER and DATABASE_APP_PASSWORD.`
    );
    this.name = 'DatabaseRoleError';
  }
}
