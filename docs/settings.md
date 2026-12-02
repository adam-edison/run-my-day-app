# Settings

A self-hosted Run My Day server reads its settings from the `.env` file in the repository folder. Create the file from the example:

```sh
cp .env.example .env
```

Then fill in each value as described below. The server checks every value when it starts. When a value is missing or wrong, the server stops and lists the setting.

Keep `.env` private. The file has the database passwords and the secret that signs sign-in cookies. Git ignores the file, so the file is never committed.

## Create the passwords and the secret

Each password and the secret is a long random value. Create each value with `openssl`, which comes with macOS and most Linux systems.

Create a password:

```sh
openssl rand -hex 32
```

Create the secret:

```sh
openssl rand -base64 32
```

Run the command once for each value, and paste each output after the `=` sign of its setting. Never reuse a value for two settings.

Never reuse a password or the secret on a second server, such as a test copy next to the main copy. Create new values for each server. With separate values, a leaked password from one server does not open the other.

Use different database user names on each server too, such as `run_my_day_test_app` on the test copy and `run_my_day_app` on the main copy. With separate user names, a test copy pointed at the main copy's database by mistake fails to sign in.

A password manager such as 1Password can create the values too. Turn symbols off, and set the length to 32 characters or more. A symbol can break a setting. For example, Docker Compose reads `$` as the start of a variable name, so a password with `$` reaches the server changed.

Save a copy of each password and the secret in a password manager. With the copies, a lost or damaged `.env` file can be rebuilt.

## Server

### PORT

The port that the server listens on.

- Example: `3000`.
- On macOS, do not use port 5000 or 7000. AirPlay Receiver listens on both ports.

### BETTER_AUTH_URL

The address where you open Run My Day in the browser.

- Example on the server's own computer: `http://localhost:3000`. The port must match `PORT`.
- Example with Tailscale: `https://my-mac.my-tailnet.ts.net`.
- The server accepts sign-in only from this address. Google sign-in also returns to this address.

## Database

The server stores its data in PostgreSQL. The database uses three roles. Each role has its own user name and password:

- The owner role owns every table. Database migrations and backups sign in as the owner.
- The app role is the role that the server signs in as. The app role sees only the signed-in user's rows.
- The auth role is the role that sign-in uses. The auth role can read and write only the sign-in tables.

### DATABASE_HOST

The computer that runs PostgreSQL.

- Example: `localhost`, when PostgreSQL runs on the same computer as the server.

### DATABASE_PORT

The port that PostgreSQL listens on.

- Example: `5432`, PostgreSQL's standard port.

### DATABASE_NAME

The name of the database.

- Example: `run_my_day`.

### DATABASE_OWNER_USER

The user name of the owner role.

- Example: `run_my_day_owner`.

### DATABASE_OWNER_PASSWORD

The password of the owner role.

- Create the password with `openssl rand -hex 32`.

### DATABASE_APP_USER

The user name of the app role.

- Example: `run_my_day_app`.
- Use a different user name from the owner and the auth role.
- The server refuses to start when the app role is a superuser or can bypass row-level security.

### DATABASE_APP_PASSWORD

The password of the app role.

- Create the password with `openssl rand -hex 32`.

### DATABASE_AUTH_USER

The user name of the auth role.

- Example: `run_my_day_auth`.

### DATABASE_AUTH_PASSWORD

The password of the auth role.

- Create the password with `openssl rand -hex 32`.

## Sign-in

### BETTER_AUTH_SECRET

The secret that signs the sign-in cookies.

- Create the secret with `openssl rand -base64 32`.
- The secret has at least 32 characters.

### AUTHENTICATION_SIGN_UPS_PER_HOUR

The number of new accounts that one address can create in an hour.

- Example: `10`.
- After the limit, a new sign-up gets a "too many requests" response until the hour ends.

## Logs

### LOG_FORMAT

The format of the server's log lines.

- `json`: one JSON object per line, for log tools.
- `pretty`: formatted lines, for reading in a terminal.

### LOG_LEVEL

The lowest level of log line that the server writes.

- Example: `info`.
- From most to least detail: `trace`, `debug`, `info`, `warn`, `error`, `fatal`. `silent` writes nothing.

## Optional settings

Leave an optional setting empty to turn its feature off.

### SENTRY_DSN

The address of a Sentry project that receives the server's errors.

- Example: `https://abc123@o123456.ingest.sentry.io/1234567`.
- When the setting is empty, the server sends nothing to Sentry.

### WEB_DIRECTORY

The folder with the exported web app, relative to `apps/server`.

- Example: `../app/dist`.
- When the setting is empty, the server serves only the API.
