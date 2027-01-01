#!/bin/sh
# Makes the two zips to upload. Usage: sh scripts/package.sh <output folder>
set -e; R=$(cd "$(dirname "$0")/.." && pwd); O=${1:?output folder}; mkdir -p "$O"; O=$(cd "$O" && pwd); T=$(mktemp -d)
cp -r "$R/theme/barberx" "$T/barberx"; mkdir -p "$T/barberx/plugin"; cp -r "$R/plugin/barberx-bookings" "$T/barberx/plugin/"; cp -r "$R/plugin/barberx-bookings" "$T/"
rm -f "$O/barberx-theme.zip" "$O/barberx-bookings.zip"; (cd "$T" && zip -qr "$O/barberx-theme.zip" barberx && zip -qr "$O/barberx-bookings.zip" barberx-bookings); rm -rf "$T"; ls -l "$O"/*.zip
