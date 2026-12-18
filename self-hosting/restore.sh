#!/bin/sh
set -eu

cd "$(dirname "$0")/.."
. ./self-hosting/common.sh

check_docker
check_settings_file

backup_folder="$(read_setting BACKUP_FOLDER)"
backups="$(find "$backup_folder" -maxdepth 1 -name 'run-my-day-*.age' -exec basename {} \; | sort -r)"
[ -n "$backups" ] || stop_with_message "There is no backup in $backup_folder. Nothing was changed."

echo "Step 1 of 4: choose the backup. The newest backup is first, and the times are UTC."
echo "$backups"
backup_name="$(ask_required 'Backup to restore')"
[ -f "$backup_folder/$backup_name" ] || stop_with_message "There is no backup called $backup_name. Nothing was changed."

echo "Step 2 of 4: enter the private key from your password manager. The key is not shown."
trap 'stty echo 2> /dev/null || true' EXIT
stty -echo 2> /dev/null || true
private_key="$(ask_required 'Private key')"
stty echo 2> /dev/null || true
echo ""

echo "Step 3 of 4: confirm."
echo "The restore deletes all current data and images and replaces them with the data and images from $backup_name."
confirmation="$(ask_required 'Type restore to continue')"
[ "$confirmation" = "restore" ] || stop_with_message "Nothing was changed."

echo "Step 4 of 4: restore the data."
docker compose stop server database-maintenance
docker compose up --detach --wait postgres image-storage || stop_with_message "The database or the image storage did not start. Read the cause with: docker compose logs postgres image-storage"
printf '%s\n' "$private_key" | docker compose run --rm --no-TTY restore tsx bin/restore.script.ts "$backup_name" || stop_with_message "The restore did not finish. The message above shows the cause. The server is stopped. Start the server again with: docker compose up --detach"
start_server
echo "Run My Day is running with the restored data."
