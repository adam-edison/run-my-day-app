# Self-hosting

Run My Day runs on your own computer with Docker. Docker runs the server and the PostgreSQL database. Nothing else needs to be installed except `openssl`, which comes with macOS and most Linux systems.

Run every command from the repository folder.

## Build the server image

No release has published a server image yet. Build the image on your computer, and give the image a version number:

```sh
sh self-hosting/build-image.sh 0.1.0
```

## Install

Start the install script. The `RUN_MY_DAY_IMAGE` value makes the script use the image that you built:

```sh
RUN_MY_DAY_IMAGE=run-my-day-server sh self-hosting/install.sh
```

The script asks for the version, the port, the address, and a backup folder. Choose a backup folder on another disk, or a folder that a sync app copies to the cloud. When the disk with the database fails, the backups on the other disk are still there.

The script shows a private key. Save the private key in a password manager. The private key is the only way to open a backup, and the server does not store it.

The script writes the settings to `.env` and starts the server. [settings.md](settings.md) explains each setting.

Only this computer can open the server's port. Other devices cannot reach the server.

## Update

Build or choose the new version. Read its release notes. Then start the update script:

```sh
sh self-hosting/update.sh
```

The script stops the server and saves an encrypted backup. It then changes the database and starts the new version. When the backup or the database change fails, the server stays off.

## Backups

The server saves an encrypted backup of the database every hour. It stores the newest 24 backups. It also stores the newest backup of each of the last 7 days and the last 4 weeks that have a backup. Older backups are deleted.

The server writes an error to its log when a backup fails, or when no new backup exists for 2 hours. Read the log with this command:

```sh
docker compose logs server
```

## Restore

Start the restore script:

```sh
sh self-hosting/restore.sh
```

The script lists the backups and asks which one to restore. It asks for the private key from your password manager.

The restore deletes all current data and replaces it with the data from the backup. When the restore fails, the current data stays as it was.

### Restore on a new computer

1. Run the install script on the new computer.
2. Copy the backups into the new backup folder.
3. In `.env`, set `DATABASE_OWNER_USER`, `DATABASE_APP_USER`, and `DATABASE_AUTH_USER` to the user names from the old computer. Skip this step when you never changed them.
4. Run the restore script, and enter the private key from the old computer.

The install on the new computer makes a new private key. Backups made on the new computer need the new key. Backups from the old computer need the old key. Save both keys.
