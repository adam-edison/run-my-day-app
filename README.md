# Run My Day

Run My Day is an audio-guided assistant that runs your whole day from your calendar. It guides each move from task to task and from appointment to appointment, at the level of detail you choose. [docs/product-vision.md](docs/product-vision.md) describes the product.

The repository has the API server, the workspace, the checks that every change runs, and the product documents. The repository does not have the client yet.

## Set up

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
   npm run settings:check
   npm run db:start
   npm run db:migrate
   ```

## Start the server

```sh
npm run server:start
```

The server listens on http://localhost:3100. http://localhost:3100/api/health reports the server version.

To run two worktrees at the same time, create a file called `.env.local` in the second worktree with the line `WORKTREE=2`. The second worktree then uses port 3200 and its own database.

## Check the code

Run the formatting check, lint, the type check, the unused code check, the duplicate code check, the secret scan, and every unit, API, and boundary test. Docker must be running, because the boundary tests start PostgreSQL in a container:

```sh
npm run check
```
