# Run My Day

Run My Day is an audio-guided assistant that runs your whole day from your calendar. It guides each move from task to task and from appointment to appointment, at the level of detail you choose. [docs/product-vision.md](docs/product-vision.md) describes the product.

## Run it on your computer

The [self-hosting guide](docs/self-hosting.md) explains how to install, update, back up, and restore Run My Day with Docker Compose.

## Set up for development

1. Install Node.js 24 and Docker.
2. Install the Doppler command-line tool. Doppler stores the development settings:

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

5. Check the settings, start the database, and apply the migrations:

   ```sh
   npm run check:settings
   npm run start:db
   npm run migrate:db
   ```

## Open the web app

```sh
npm run build:web
npm run start:server
```

Open http://localhost:3100 to create an account or sign in. The same server reports its version at http://localhost:3100/api/health.

To run two worktrees at the same time, create a file called `.env.local` in the second worktree with the line `WORKTREE=2`. The second worktree then uses port 3200 and its own database.

## Check the code

Run the static checks and the unit, component, API, and boundary tests. The boundary tests start PostgreSQL in Docker.

```sh
npm run check
```

Install Chromium once, then run the browser tests against the exported web app and a test server with its own PostgreSQL database.

```sh
npm run test:e2e:install
npm run test:e2e
```

Run the Docker Compose install, upgrade, and restore tests with `npm run test:self-hosting`.
