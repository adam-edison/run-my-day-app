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

find_clipboard_command() {
  case "$(uname -s)" in
    Darwin) echo "pbcopy" ;;
    MINGW* | MSYS* | CYGWIN*) echo "clip.exe" ;;
    *)
      if [ -n "${WSL_DISTRO_NAME:-}" ]; then
        echo "clip.exe"
      elif [ -n "${WAYLAND_DISPLAY:-}" ] && command -v wl-copy > /dev/null; then
        echo "wl-copy"
      elif [ -n "${DISPLAY:-}" ] && command -v xclip > /dev/null; then
        echo "xclip -selection clipboard"
      fi
      ;;
  esac
}

show_how_to_save_key() {
  read_key="sed -n 's/^$key_name=//p' \"$(pwd)/.env\""
  clipboard_command="$(find_clipboard_command)"
  echo ""
  echo "Save a copy of the key in your password manager now."
  if [ -n "$clipboard_command" ]; then
    echo "To copy the key, run this command in another terminal window:"
    echo ""
    printf '  %s\n' "$read_key | tr -d '\\n' | $clipboard_command"
  else
    echo "To show the key, run this command in another terminal window:"
    echo ""
    printf '  %s\n' "$read_key"
  fi
  echo ""
}

confirm_key_is_saved() {
  while true; do
    printf '%s' "Did you save the key in a secure location? (y/N): "
    if ! read -r answer; then
      echo ""
      echo "Nobody answered. Save the key before you connect Google Calendar."
      return
    fi
    case "$answer" in
      [Yy] | [Yy][Ee][Ss]) return ;;
    esac
    echo ""
    echo "The backups do not hold this key. If you lose .env and have no copy of the key, nobody can ever read the saved Google Calendar connections again. Each user must then connect Google Calendar again."
    echo ""
  done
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
echo "$result"
show_how_to_save_key
confirm_key_is_saved
