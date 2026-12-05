# run-my-day-app

Monorepo for the Run My Day application

Choose the section for what you want to do:

- [Development](#development): change the code.
- [Run your own copy on this computer](#run-your-own-copy-on-this-computer): use Run My Day every day.
- [Deployment](#deployment): run Run My Day on another computer or a rented server.

## Development

### First-time setup

1. Install Node.js 24 and Docker.

2. Install the Doppler command-line tool. Doppler stores the development passwords:

   ```sh
   brew install gnupg
   brew install dopplerhq/cli/doppler
   ```

3. Download the repository and install the packages:

   ```sh
   git clone https://github.com/adam-edison/run-my-day-app.git
   cd run-my-day-app
   npm install
   ```

4. Sign in to Doppler, then choose the Run My Day project and its `dev` config:

   ```sh
   doppler login
   doppler setup
   ```

   The `dev` config must have these settings. [docs/settings.md](docs/settings.md) explains most of them:
   - `SERVER_SETUP`: `one-user`
   - `DATABASE_HOST`: `localhost`
   - `DATABASE_NAME`
   - `DATABASE_OWNER_USER` and `DATABASE_OWNER_PASSWORD`
   - `DATABASE_APP_USER` and `DATABASE_APP_PASSWORD`
   - `DATABASE_AUTH_USER` and `DATABASE_AUTH_PASSWORD`
   - `BETTER_AUTH_SECRET`
   - `AUTHENTICATION_SIGN_UPS_PER_HOUR`: `1000`
   - `LOG_FORMAT`: `pretty`
   - `LOG_LEVEL`: `info`

5. Check the settings, start the database, and create its tables:

   ```sh
   npm run settings:check
   npm run db:start
   npm run db:migrate
   ```

### Every day

Build the web app and start the server:

```sh
npm run dev
```

Open http://localhost:3100. After a code change, stop the server and run the command again.

To run two worktrees at the same time, create a file called `.env.local` in the second worktree with the line `WORKTREE=2`. The second worktree then uses port 3200 and its own database.

### Phones

The Android commands need Java 17 or newer, the Android SDK, and the `JAVA_HOME` and `ANDROID_HOME` variables. The iPhone commands need Xcode with an iOS simulator. [Expo's setup guide](https://docs.expo.dev/get-started/set-up-your-environment/) explains how to install both.

With the server running, start the app on an Android emulator or a phone connected by USB:

```sh
npm run android:dev
```

With the server running, start the app on an iPhone simulator:

```sh
npm run ios:dev
```

### Pull requests

Every change reaches `main` through a pull request. Install the [GitHub CLI](https://cli.github.com/) and sign in once:

```sh
gh auth login
```

Push your branch, then open the pull request and ask CodeRabbit for a review:

```sh
npm run pull-request:open -- --fill
```

### Tests

Run every code check, unit test, component test, API test, and boundary test. Docker must be running:

```sh
npm run check
```

Run the browser tests. The first command is needed only once:

```sh
npx playwright install chromium
npm run test:e2e
```

Run the Android tests on a running emulator, or the iPhone tests on a simulator. Both need [Maestro](https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli). The `IOS_DEVICE` variable picks another simulator than the iPhone 17:

```sh
npm run test:android
npm run test:ios
```

Run the self-hosting tests. They build the server image, then install, update, and restore a server in a separate folder:

```sh
npm run test:self-hosting
```

## Run your own copy on this computer

You need Docker, Git, and `openssl`. You do not need Node.js or Doppler.

Use a separate folder from your development folder. Both use a file called `.env`, so they cannot share a folder.

1. Download the repository into its own folder:

   ```sh
   git clone https://github.com/adam-edison/run-my-day-app.git run-my-day
   cd run-my-day
   ```

2. Build the server image. No release has published an image yet:

   ```sh
   sh self-hosting/build-image.sh 0.1.0
   ```

3. Start the install script, and answer its questions. Enter `0.1.0` as the version:

   ```sh
   RUN_MY_DAY_IMAGE=run-my-day-server sh self-hosting/install.sh
   ```

4. Save the private key that the script shows in a password manager. Without the key, no backup can be opened.

5. Open http://localhost:3000.

Only this computer can open this copy. Your phone cannot reach it yet.

[docs/self-hosting.md](docs/self-hosting.md) explains updates, backups, and restores. [docs/settings.md](docs/settings.md) explains each setting.

## Deployment

Run My Day is not ready for use from other devices yet. These parts work today:

- The install steps above also build and start the server on another computer, such as a home server or a rented server. Only a Mac with an Apple chip has been tested so far.
- The server saves an encrypted backup every hour.

These parts do not exist yet:

- Other devices cannot reach the server. Access through Tailscale is planned in [issue #94](https://github.com/adam-edison/run-my-day-app/issues/94).
- No image is published, so each computer builds its own.
- The paid hosted version does not exist. It is planned on DigitalOcean.
