#!/bin/sh
set -eu

cd "$(dirname "$0")/.."
. ./self-hosting/common.sh

umask 077

check_docker
check_settings_file

old_version="$(read_setting RUN_MY_DAY_VERSION)"
image="$(read_setting RUN_MY_DAY_IMAGE)"
echo "The current version is $old_version."
echo "Read the release notes of the new version before you continue:"
echo "https://github.com/adam-edison/run-my-day-app/releases"
new_version="$(ask_required 'Version to update to')"

docker image inspect "$image:$new_version" > /dev/null 2>&1 || docker pull "$image:$new_version" || stop_with_message "The image $image:$new_version was not found. Nothing was changed."

docker compose stop server backup
write_setting RUN_MY_DAY_VERSION "$new_version"
echo "Saving a backup, updating the database, and starting version $new_version."
start_server
echo "Run My Day is running version $new_version."
