stop_with_message() {
  echo "$1" >&2
  exit 1
}

check_docker() {
  docker compose version > /dev/null 2>&1 || stop_with_message "Docker Compose does not work on this computer. Install Docker, start Docker, then run this script again."
  docker info > /dev/null 2>&1 || stop_with_message "Docker is not running. Start Docker, then run this script again."
}

check_settings_file() {
  [ -f .env ] || stop_with_message "There is no settings file. Run this command first: sh self-hosting/install.sh"
}

read_setting() {
  sed -n "s/^$1=//p" .env
}

write_setting() {
  setting_name="$1"
  setting_value="$2"
  awk -v line="$setting_name=$setting_value" -v start="$setting_name=" \
    'index($0, start) == 1 { print line; next } { print }' .env > .env.partial
  mv .env.partial .env
}

ask_with_default() {
  printf '%s [%s]: ' "$1" "$2" >&2
  read -r answer || answer=""
  echo "${answer:-$2}"
}

ask_required() {
  printf '%s: ' "$1" >&2
  read -r answer || answer=""
  [ -n "$answer" ] || stop_with_message "An answer is required. Nothing more was changed."
  echo "$answer"
}

start_server() {
  docker compose up --detach --wait || stop_with_message "The server did not start. Read the cause with: docker compose logs migrate server"
}
