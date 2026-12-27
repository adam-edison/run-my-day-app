#!/bin/sh
set -eu

cd "$(dirname "$0")/.."
. ./self-hosting/common.sh
export LC_ALL=C

key_name="CALENDAR_TOKEN_ENCRYPTION_KEY"
key_line="^[[:space:]]*(export[[:space:]]+)?$key_name[[:space:]]*[=:]"
empty_key_line="$key_line[[:space:]]*(\"\"|'')?([[:space:]]+#.*)?[[:space:]]*\$"

has_key() {
  grep -E "$key_line" .env | grep -Eqv "$empty_key_line"
}

write_settings_with_key() {
  if grep -Eq "$empty_key_line" "$1"; then
    sed -E "s,$empty_key_line,$key_name=$2," "$1"
  else
    cat "$1"
    [ -z "$(tail -c 1 "$1")" ] || echo ""
    echo "$key_name=$2"
  fi
}

if [ -e .env ] && has_key; then
  chmod 600 .env
  echo "Kept the calendar key that .env already has."
  exit 0
fi

if [ -e .env ]; then
  source_file=".env"
  settings_file="$(readlink -f .env)"
  result="Added a new calendar key to .env."
else
  source_file=".env.example"
  settings_file=".env"
  result="Created .env with a new calendar key."
fi

new_key="$(openssl rand -base64 32)" || stop_with_message "The calendar key could not be created, and no settings were changed. Install openssl, then run this script again."
new_file="$(mktemp "$settings_file.XXXXXX")"
trap 'rm -f "$new_file"' EXIT
write_settings_with_key "$source_file" "$new_key" > "$new_file"
mv "$new_file" "$settings_file"
echo "$result Keep a copy of the key apart from the backups."
