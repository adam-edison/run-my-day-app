# Set up the Mac mini for the harness

The harness runs the boundary tests, the browser tests, and the hand test copies of the app on a Mac mini. The Claude Code sessions, the clones, and the other checks stay on the MacBook Pro. Do these steps once.

## On the Mac mini

1. Install Docker Desktop. In its settings, turn on "Start Docker Desktop when you sign in to your computer".
2. Install Tailscale from its website or the App Store, and sign in with the account that the MacBook Pro and the phone use. In the Tailscale admin console, turn on MagicDNS and HTTPS certificates.
3. In System Settings, open General and then Sharing, and turn on Remote Login for your user.
4. In System Settings, open Energy, and turn on "Prevent automatic sleeping when the display is off".
5. Keep at least 10 GB of disk space free. The harness warns when there is less.

Stay signed in on the Mac mini, because Docker Desktop runs only while a user is signed in.

## On the MacBook Pro

1. Add the Mac mini to `~/.ssh/config` with the alias `mac-mini`. The harness reads this alias from `tools/harness/harness.settings.json`.

   ```text
   Host mac-mini
     HostName <the Tailscale name of the Mac mini>
     User <your user on the Mac mini>
   ```

2. When the Mac mini does not have your SSH key yet, copy it there with `ssh-copy-id mac-mini`.
3. Run `ssh mac-mini true` once, and accept the key of the Mac mini. After that, the command ends without a question.

## The development settings

The hand test copies read the development settings from Doppler. The Mac mini uses its own token, which can only read them.

1. In Doppler, open the `run-my-day` project and its `dev` config. Under Access, create a service token with read access.
2. Open a terminal on the Mac mini, and run this command. It waits for the token without showing it.

   ```sh
   read -rs token
   ```

3. Paste the token, and press Return. Then save it in the Docker volume that the harness reads:

   ```sh
   printf %s "$token" | docker run --rm --interactive --volume run-my-day-harness-doppler:/root/.doppler dopplerhq/cli:3 configure set token --scope /
   ```

4. Run `unset token`.

To replace the token, repeat these steps with a new one, and revoke the old one in Doppler.

## Google Calendar

Google sends the browser back only to addresses that the OAuth client lists. In the Google Cloud console, add an authorized redirect URI for each stream that connects Google Calendar:

- On the Mac mini, stream 1 uses `https://<the Tailscale name of the Mac mini>:4243/api/calendar/google/callback`.
- On the MacBook Pro, stream 1 uses `http://localhost:3200/api/calendar/google/callback`.

Each further stream adds 100 to the port, such as 4343 and 3300 for stream 2.

## Check the setup

Start the harness with the `harness-start` skill. It first checks the connection, Docker, the image, the settings, and the disk space. When the Mac mini cannot be used, it names the reason and starts nothing. The first start builds the image, which takes a few minutes.
