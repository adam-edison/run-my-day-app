# Self-hosting

This guide explains how to update, back up, and restore your own Run My Day server. The [README](../README.md#run-your-own-copy-on-this-computer) has the install steps.

Run every command from the folder where you installed Run My Day.

## Backup folder

The install script asks for a backup folder. Choose a folder on another disk, or a folder that a sync app copies to the cloud. When the disk with the database fails, the backups are still safe.

## Private key

The install script shows a private key. Save the key in a password manager. Only this key can open a backup, and the server does not store the key.

## Update

1. Download the new code:

   ```sh
   git pull
   ```

2. Build the new image with a new version number, such as `0.2.0`:

   ```sh
   sh self-hosting/build-image.sh 0.2.0
   ```

3. Start the update script, and enter the new version number:

   ```sh
   sh self-hosting/update.sh
   ```

The script stops the server and saves an encrypted backup. It then changes the database and starts the new version. When the backup or the database change fails, the server stays off.

## Backups

The server saves an encrypted backup every hour. It stores these backups and deletes older ones:

- The newest 24 backups.
- The newest backup of each day, for the last 7 days that have a backup.
- The newest backup of each week, for the last 4 weeks that have a backup.

The server writes an error to its log when a backup fails, or when no new backup exists for 2 hours. Read the log with this command:

```sh
docker compose logs server
```

## Restore

Start the restore script:

```sh
sh self-hosting/restore.sh
```

The script lists the backups and asks which one to restore. It then asks for your private key.

The restore deletes all current data and replaces it with the data from the backup. When the restore fails, the current data stays as it was.

### Restore on a new computer

1. Install Run My Day on the new computer.
2. Copy the old backups into the new backup folder.
3. Start the restore script, and enter the private key from the old computer.

The new computer has its own private key. Its new backups need the new key, and the old backups need the old key. Save both keys.
