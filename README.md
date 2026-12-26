# Run My Day

Run My Day is an audio-guided assistant that runs your whole day from your calendar. It guides each move from task to task and from appointment to appointment, at the level of detail you choose. [docs/product-vision.md](docs/product-vision.md) describes the product.

## Run it on your computer

The [self-hosting guide](docs/self-hosting.md) explains how to install, update, back up, and restore Run My Day with Docker Compose.

### Connect your Google Calendar

Run My Day works without a calendar. To connect one, set up these two parts yourself:

1. **A Google OAuth client (required).** Google sends you back only to addresses that this client lists, so add the address of your server to it. Follow [Google Calendar](docs/self-hosting.md#google-calendar) in the guide.
2. **A public address for Google's reports (optional).** With it, the server reads your calendar as soon as an event changes. Without it, the server checks your calendar every 5 minutes. Tailscale Funnel can give you this address. Follow [Follow calendar changes right away](docs/self-hosting.md#follow-calendar-changes-right-away) in the guide.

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
   npm run settings:check
   npm run db:start
   npm run db:migrate
   ```

## Open the web app

```sh
npm run build:web
npm run start:server
```

Open http://localhost:3100 to create an account or sign in. The same server reports its version at http://localhost:3100/api/health.

To run two worktrees at the same time, create a file called `.env.local` in the second worktree with the line `WORKTREE=2`. The second worktree then uses port 3200 and its own database.

### Open the web app on a phone

A phone opens the server through [Tailscale Serve](https://tailscale.com/kb/1312/serve), which gives the computer an HTTPS address that only your tailnet can open. Install Tailscale on the computer and the phone, and sign in to the same account on both. Make the `tailscale` command work in Terminal, as the [Tailscale CLI guide](https://tailscale.com/kb/1080/cli) shows. Turn on MagicDNS and HTTPS Certificates in the DNS page of the Tailscale admin console.

The dev settings require `TAILSCALE_HOST`, the Tailscale host of the computer, such as `my-machine.my-tailnet.ts.net`. Put it in Doppler. On a second computer, put that computer's host in the `.env.local` file of each worktree. Start the server, then share it in a second terminal:

```sh
npm run share:start
```

Open the printed address on the phone, such as `https://my-machine.my-tailnet.ts.net:4143` in worktree 1. Each worktree shares on its own port, such as 4243 in worktree 2. `npm run share:stop` removes only the share of the worktree.

## Check the code

Run the static checks with `npm run check`, and then the unit, component, API, and boundary tests. The boundary tests start PostgreSQL in Docker.

```sh
npm run check
npm run test:unit
npm run test:component
npm run test:api
npm run test:boundary
```

Install Chromium once, then run the browser tests against the exported web app and a test server with its own PostgreSQL database.

```sh
npm run test:e2e:install
npm run test:e2e
```

Claude Code and its subagents cannot start these commands. The rules in `.claude/settings.json` send them to `tools/harness/run-harness-test.script.ts`, which runs only the test files that the branch added or changed, and the ones that failed.

Run the Docker Compose install, upgrade, and restore tests with `npm run test:self-hosting`.
