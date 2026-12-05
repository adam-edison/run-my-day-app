# Settings

A self-hosted Run My Day server reads its settings from a file called `.env` in the repository folder. The install script creates the `.env` file and fills in every value. [self-hosting.md](self-hosting.md) explains the install script.

To fill in the values yourself, copy the example file and open `.env` in a text editor:

```sh
cp .env.example .env
```

The server checks every value when it starts. When a value is missing or has the wrong form, the server does not start. Instead, the server prints the name of each setting that has a problem.

Keep the `.env` file private. The file has the database passwords and the secret that protects sign-in. The repository's `.gitignore` file lists `.env`, so Git never adds the `.env` file to a commit.

## Create the passwords and the secret

Each password and the secret is a long random value. Create each value with the `openssl` command. The `openssl` command comes with macOS and with most Linux systems.

To create a password, run this command:

```sh
openssl rand -hex 32
```

To create the secret, run this command:

```sh
openssl rand -base64 32
```

Each command prints a new random value every time it runs. Run the command once for each password and once for the secret. Paste each printed value after the `=` sign of its setting. Do not paste the same value into two settings.

### Use new values on every server

You might run a second Run My Day server, such as a test copy next to your main copy. Create new passwords and a new secret for the second server. Do not copy the values from the first server.

When each server has its own passwords, someone who learns a password from one server cannot use that password to sign in to the other server's database.

Give each server its own database name and its own database user names too. For example, use the database name `run_my_day_test` on the test copy and `run_my_day` on the main copy. Use the user name `run_my_day_test_app` on the test copy and `run_my_day_app` on the main copy.

Suppose the test copy's settings point at the main copy's PostgreSQL server by mistake. The test copy then fails to connect, because the main copy's PostgreSQL server has no database called `run_my_day_test` and no user called `run_my_day_test_app`.

### Create the values with a password manager

A password manager such as 1Password can also create the passwords and the secret. In the password manager's generator, turn symbols off, and set the length to 32 characters or more.

Symbols can break a setting. For example, Docker Compose treats `$` as the start of a variable name. Docker Compose replaces `$` and the letters after it with the value of that variable. The server then receives a different password from the one in the file, and the server cannot sign in to the database.

### Save a copy of each value

Save a copy of each password and the secret in a password manager. If the `.env` file is deleted or damaged, create a new `.env` file from the example file. Then paste the saved values back in.

## Version

### RUN_MY_DAY_IMAGE

The name of the server image that Docker runs.

- Example: `run-my-day-server`, when you built the image on your computer.

### RUN_MY_DAY_VERSION

The version of the server image that Docker runs.

- Example: `0.1.0`.
- The update script changes this value.

### RUN_MY_DAY_USER_ID and RUN_MY_DAY_GROUP_ID

The numbers of the computer user and group that own the backup files.

- Find your user number with `id -u` and your group number with `id -g`.

## Backups

### BACKUP_FOLDER

The full path of the folder on your computer that stores the backups.

- Example: `/Volumes/Backups/run-my-day`.

### BACKUP_PUBLIC_KEY

The public key that encrypts each backup. Only the matching private key can open a backup.

- The install script creates both keys.
- Never put the private key in the `.env` file.

## Server

### PORT

The port number on your computer where you open Run My Day.

- Example: `3000`.
- On macOS, do not use port 5000 or port 7000. The AirPlay Receiver in macOS already listens on both ports.

### BETTER_AUTH_URL

The web address where you open Run My Day in the browser.

- Example when the browser runs on the server's own computer: `http://localhost:3000`. The port number in the address must be the same as `PORT`.
- Example when you reach the server through Tailscale: `https://my-mac.my-tailnet.ts.net`.
- The server accepts sign-in requests only from pages at this address.
- After a Google sign-in, Google sends the browser back to this address.

### SERVER_SETUP

Who uses the server: only you, or other people too.

- `one-user`: only you use the server, such as Run My Day on your own computer. The install script writes this value.
- `many-user`: other people sign up on the server too.

## Database

The server stores its data in a PostgreSQL database. The database has three roles. A role is a database user with its own user name, its own password, and its own permissions.

- The owner role owns every table in the database. Database migrations and backups sign in to the database as the owner role.
- The app role is the role that the server signs in as. When the server reads or changes data, the database returns only the rows that belong to the signed-in Run My Day user.
- The auth role is the role that the sign-in code signs in as. The auth role can read and change only the tables that store accounts and sign-in sessions.

PostgreSQL runs in Docker, next to the server. Other devices and other programs on your computer cannot reach the database.

PostgreSQL saves the database name, the user names, and the passwords when the server starts for the first time. Changing these settings in `.env` later does not change them in the database.

### DATABASE_NAME

The name of the database that stores Run My Day's data.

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
- Use a user name that is different from the owner role's user name and the auth role's user name.
- The server refuses to start when the app role is a PostgreSQL superuser. The server also refuses to start when the app role has permission to read every user's rows.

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

The secret that the server uses to sign the sign-in cookies. A browser stores a sign-in cookie after the user signs in. The signature lets the server detect a cookie that someone has changed or made up.

- Create the secret with `openssl rand -base64 32`.
- The secret must have at least 32 characters.

### AUTHENTICATION_SIGN_UPS_PER_HOUR

The highest number of new accounts that one network address can create in one hour.

- Example: `10`.
- Suppose one network address has already created that many accounts within the hour. The server then refuses each further sign-up from that address with a "too many requests" response until the hour has passed.

## Logs

### LOG_FORMAT

The format of the lines that the server writes to its log.

- `json`: the server writes each log line as one JSON object. Log tools read this format.
- `pretty`: the server writes each log line as readable text. People read this format in a terminal.

### LOG_LEVEL

The least serious level of log line that the server writes.

- Example: `info`. With `info`, the server writes `info`, `warn`, `error`, and `fatal` lines, and it leaves out `debug` and `trace` lines.
- The levels, from least serious to most serious: `trace`, `debug`, `info`, `warn`, `error`, `fatal`.
- With `silent`, the server writes no log lines.

## Optional settings

The server starts without these settings. You may leave each value empty.

### SENTRY_DSN

The address of a Sentry project. Sentry is a service that collects errors from the server.

- Example: `https://abc123@o123456.ingest.sentry.io/1234567`.
- When the value is empty, the server sends nothing to Sentry.
