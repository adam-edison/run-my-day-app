#!/bin/sh
set -eu

cd "$(dirname "$0")/.."
. ./self-hosting/common.sh

umask 077

check_docker
command -v openssl > /dev/null 2>&1 || stop_with_message "The openssl command is missing. Install openssl, then run this script again."
[ ! -f .env ] || stop_with_message "A settings file already exists, so nothing was changed. To update the server, run: sh self-hosting/update.sh"

echo "Step 1 of 4: choose the settings."
image="${RUN_MY_DAY_IMAGE:-ghcr.io/adam-edison/run-my-day-server}"
version="$(ask_required 'Version of Run My Day to install, such as 0.1.0')"
port="$(ask_with_default 'Port on this computer' 3000)"
address="$(ask_with_default 'Address where you open Run My Day' "http://localhost:$port")"
backup_folder="$(ask_required 'Full path of the folder for backups, such as a folder on a second disk')"

case "$backup_folder" in
  /*) ;;
  *) stop_with_message "The backup folder must be a full path that starts with /. Nothing was changed." ;;
esac

mkdir -p "$backup_folder"

echo "Step 2 of 4: create the backup key."
key_text="$(docker run --rm "$image:$version" age-keygen -pq 2> /dev/null)" || stop_with_message "The image $image:$version did not run. Check the version, then run this script again. Nothing was changed."
public_key="$(echo "$key_text" | sed -n 's/^# public key: //p')"
private_key="$(echo "$key_text" | sed -n '/^AGE-SECRET-KEY-/p')"
[ -n "$public_key" ] || stop_with_message "The backup key could not be created. Nothing was changed."
echo "Save this private key in a password manager. Without this key, no backup can be restored:"
echo "$private_key"
saved="$(ask_required 'Type saved after you saved the key')"
[ "$saved" = "saved" ] || stop_with_message "The key was not saved. Run this script again to get a new key."

echo "Step 3 of 4: write the settings file."
cp .env.example .env
write_setting RUN_MY_DAY_IMAGE "$image"
write_setting RUN_MY_DAY_VERSION "$version"
write_setting RUN_MY_DAY_USER_ID "$(id -u)"
write_setting RUN_MY_DAY_GROUP_ID "$(id -g)"
write_setting PORT "$port"
write_setting BETTER_AUTH_URL "$address"
write_setting BACKUP_FOLDER "$backup_folder"
write_setting BACKUP_PUBLIC_KEY "$public_key"
write_setting DATABASE_OWNER_PASSWORD "$(openssl rand -hex 32)"
write_setting DATABASE_APP_PASSWORD "$(openssl rand -hex 32)"
write_setting DATABASE_AUTH_PASSWORD "$(openssl rand -hex 32)"
write_setting BETTER_AUTH_SECRET "$(openssl rand -base64 32)"

echo "Step 4 of 4: start the server."
start_server
echo "Run My Day is running at $address"
echo "Save a copy of the .env file's values in your password manager."
