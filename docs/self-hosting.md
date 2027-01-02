# Self-host Run My Day

Run Run My Day on your own computer with Docker Compose. Open the web app from a browser on that computer.

## Install

1. Install Docker with Docker Compose. Download the Run My Day source and open a terminal in that folder.
2. Build the image with a version tag. These commands use `0.1.0` as an example.

   ```sh
   sh self-hosting/build-image.sh 0.1.0
   ```

3. Create the settings file and a folder for backups.

   ```sh
   sh self-hosting/create-settings.sh
   mkdir -m 700 backups
   ```

   The script creates `.env` from `.env.example` and makes it readable only by you. It also creates `CALENDAR_TOKEN_ENCRYPTION_KEY`, the key that encrypts each Google Calendar connection. It never replaces a key that `.env` already has. After it creates the key, it shows a command that copies the key, and asks whether you saved the key. Save the key in a password manager.

4. In `.env`, set `RUN_MY_DAY_VERSION` to the tag you built and `BACKUP_FOLDER` to `./backups`. Set `RUN_MY_DAY_USER_ID` and `RUN_MY_DAY_GROUP_ID` to the output of `id -u` and `id -g`, respectively. The maintenance process needs write access to the backup folder.
5. Run `openssl rand -hex 32` separately for each database password, `GARAGE_RPC_SECRET`, and `IMAGE_STORAGE_SECRET_ACCESS_KEY`. Run `openssl rand -base64 32` for `BETTER_AUTH_SECRET`. Set `IMAGE_STORAGE_ACCESS_KEY_ID` to `GK` followed by the output of `openssl rand -hex 12`. Put the values in `.env`.
6. Generate a backup key pair.

   ```sh
   docker run --rm run-my-day-server:0.1.0 age-keygen -pq
   ```

   Put the public key starting with `age1pq1` in `BACKUP_PUBLIC_KEY`. Save the private key starting with `AGE-SECRET-KEY-PQ-1` in a password manager. You need it to restore your backups.

7. Start the containers and open http://localhost:3000. If you change `PORT`, update `BETTER_AUTH_URL` to match the address you open in your browser.

   ```sh
   docker compose up --detach --wait
   ```

Use a backup folder on another disk or copy the encrypted backups off this computer. A disk failure can destroy the database and any backups on that disk.

## Invitation codes

Anyone who can open your server can create an account. To let in only people who have a code, follow [Invitation codes](invitation-codes.md).

## Google Calendar

Run My Day reads Google Calendar through your own Google Cloud project. Without these settings, the app runs without a calendar.

1. In the Google Cloud console, create a project, enable the Google Calendar API, and set up the OAuth consent screen.
2. Create an OAuth client of type Web application. Add `<BETTER_AUTH_URL>/api/calendar/google/callback` as an authorized redirect URI, such as `http://localhost:3000/api/calendar/google/callback`. Any address other than `localhost` must start with `https://`.
3. Put the client ID in `GOOGLE_CLIENT_ID` and the client secret in `GOOGLE_CLIENT_SECRET`.
4. Keep a copy of `CALENDAR_TOKEN_ENCRYPTION_KEY` from `.env` apart from the backups. Without the key, each user must connect Google Calendar again. If an older install has no key, run `sh self-hosting/create-settings.sh` once to add it.
5. Restart the containers, and connect Google Calendar in Settings.

If Google shows "Error 400: redirect_uri_mismatch", the client does not list the address that you use. Add the redirect URI from step 2 with your exact `BETTER_AUTH_URL`. Google can take from 5 minutes to a few hours to apply the change.

### Follow calendar changes right away

The server checks each blocks calendar every 5 minutes. Google can also report each change right away, when it can reach the server at a public HTTPS address. Tailscale Funnel gives the server such an address. This command makes only the path for Google's reports public.

1. Install Tailscale on the computer that runs the server. In the Tailscale admin console, turn on MagicDNS and HTTPS certificates.
2. Open the path. If you changed `PORT`, use your port in place of `3000`.

   ```sh
   tailscale funnel --bg --https=8443 --set-path=/api/calendar/google/notifications http://127.0.0.1:3000/api/calendar/google/notifications
   ```

   If the command says that Funnel is not enabled, open the link that it prints, and allow Funnel. A new public address can take up to 10 minutes to work.

3. Put the public address in `CALENDAR_PUSH_ADDRESS`, without the path, such as `https://my-machine.my-tailnet.ts.net:8443`.
4. Restart the containers. The server asks Google to report changes at its next check.

To stop the reports, run the same command with `off` at the end, empty `CALENDAR_PUSH_ADDRESS`, and restart the containers.

## Update

1. Read the release notes, get the new source, and build it with a new version tag.
2. Stop the running containers while keeping the database and image volumes.

   ```sh
   docker compose down --remove-orphans
   ```

3. Set `RUN_MY_DAY_VERSION` in `.env` to the new tag. Start the containers again with `docker compose up --detach --wait`.

PostgreSQL stores the data. The image-storage container stores task images through the S3 API. Database maintenance writes and checks an encrypted backup before applying migrations. Compose starts the web server when maintenance reports that the update is ready. The web server uses the app and auth logins.

If an update fails, read `docker compose logs database-maintenance`. Fix the cause and repeat steps 2 and 3. Docker allows ten minutes for maintenance to start by default. Set `RUN_MY_DAY_MAINTENANCE_START_PERIOD` if your database needs longer.

## Backups

Database maintenance writes an encrypted backup at each start and every hour. Each backup holds the database and every task image. It keeps the newest 24 backups, the newest backup from each of the last seven days with backups, and the newest from each of the last four weeks with backups. Backup names use UTC.

Every hour, maintenance also deletes stored images that no task has, once they are more than an hour old.

Maintenance records the backup time in PostgreSQL. The server reads that time every five minutes and logs an error when it is more than two hours old. Read the logs with `docker compose logs database-maintenance server`.

## Restore

From your installation folder, run `sh self-hosting/restore.sh`. Select a backup and enter its private key. Type `restore` when you are ready to replace the current database and images.

The script stops the server and maintenance before starting the restore container. If the restore transaction fails, your current data stays in place and the server stays stopped. The images are restored after the database. If copying the images fails, the restored database stays in place, and the current images stay alongside any backup images already copied. You can fix the cause and retry.

After a successful restore, the script restarts Run My Day. If the restart fails, the restored data stays in place. Read the logs and start the containers again after fixing the cause.

Backups and restores use temporary memory for the unencrypted dump and images. A backup holds every image twice in that memory while it builds the archive. A restore also needs space for the expanded SQL script.

To recover on another computer, install the same version that wrote the backup or a newer one. Use the same database role names so PostgreSQL can restore the backup's permissions. Before you restore, put the `CALENDAR_TOKEN_ENCRYPTION_KEY` of the old computer into the new `.env`, because the restored Google Calendar connections need it. Copy the encrypted backup into the new backup folder and enter the private key that belongs to that backup. The installation uses its configured public key for future backups.
