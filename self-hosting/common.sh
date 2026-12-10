stop_with_message() {
  echo "$1" >&2
  exit 1
}

check_docker() {
  docker compose version > /dev/null 2>&1 || stop_with_message "Docker Compose does not work on this computer. Install Docker, start Docker, then run this script again."
  docker info > /dev/null 2>&1 || stop_with_message "Docker is not running. Start Docker, then run this script again."
}

check_settings_file() {
  [ -f .env ] || stop_with_message "There is no settings file. Install Run My Day first, with the install steps in docs/self-hosting.md."
}

read_setting() {
  docker compose config --format json > /dev/null
  docker compose config --environment | sed -n "s/^$1=//p"
}

ask_required() {
  printf '%s: ' "$1" >&2
  read -r answer || answer=""
  [ -n "$answer" ] || stop_with_message "An answer is required. Nothing more was changed."
  echo "$answer"
}

start_server() {
  docker compose up --detach --wait || stop_with_message "The server did not start. Read the cause with: docker compose logs database-maintenance server"
}
