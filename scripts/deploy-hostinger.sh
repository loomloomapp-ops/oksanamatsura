#!/bin/sh
# Uploads the static build (`npm run build:static`, folder out/) to the Hostinger shared hosting over SSH.
# The new files are unpacked next to public_html and swapped in at the end, so visitors never see a half-copied site.
# lead-config.php (the form's secrets, next to public_html) is created once from the example and never overwritten.
#
#   HOSTINGER_SSH=u932415294@217.65.157.116 HOSTINGER_PORT=65002 HOSTINGER_DOMAIN=oksanamatsurakredyty.pl scripts/deploy-hostinger.sh
#
# SSH asks for the password unless a key is set up.
set -eu
cd "$(dirname "$0")/.."

: "${HOSTINGER_SSH:?set HOSTINGER_SSH, e.g. u932415294@217.65.157.116}"
PORT="${HOSTINGER_PORT:-65002}"
DOMAIN="${HOSTINGER_DOMAIN:-oksanamatsurakredyty.pl}"
[ -f out/pl.html ] || { echo "out/ is missing: run npm run build:static first" >&2; exit 1; }

{ COPYFILE_DISABLE=1 tar --no-xattrs -czf - -C out . ; } | ssh -p "$PORT" "$HOSTINGER_SSH" "
  set -e
  cd ~/domains/$DOMAIN
  rm -rf public_html.new public_html.old
  mkdir public_html.new
  tar -xzf - -C public_html.new
  find public_html.new -type d -exec chmod 755 {} +
  find public_html.new -type f -exec chmod 644 {} +
  mv public_html public_html.old
  mv public_html.new public_html
  rm -rf public_html.old
  [ -f lead-config.php ] || printf '%s\n' '<?php' 'return [' \"  'sheet_webhook' => '',\" \"  'sheet_secret' => '',\" \"  'email_to' => '',\" \"  'email_from' => '',\" \"  'resend_api_key' => '',\" \"  'email_experts' => [],\" '];' > lead-config.php
  chmod 600 lead-config.php
  echo deployed: \$(find public_html -type f | wc -l) files
"
