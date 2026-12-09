#!/bin/sh
set -eu

# Compatibility entrypoint for installation links published before the
# installer moved to immutable GitHub Release assets: downloads the installer
# of the latest release and runs it once, with the same arguments.
installer_url="https://github.com/push-in/pam/releases/latest/download/install.sh"

installer=$(mktemp "${TMPDIR:-/tmp}/pam-install.XXXXXX")
trap 'rm -f "$installer"' EXIT

if command -v curl >/dev/null 2>&1; then
    curl --proto '=https' --tlsv1.2 -fsSL "$installer_url" -o "$installer"
elif command -v wget >/dev/null 2>&1; then
    wget -q --https-only -O "$installer" "$installer_url"
else
    echo "PAM installer: curl or wget is required." >&2
    exit 1
fi

sh "$installer" "$@"
