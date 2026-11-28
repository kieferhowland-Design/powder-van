#!/usr/bin/env bash
# Builds dist/preview.html: a single-file copy for claude.ai artifacts (no service worker, no live fetch).
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p dist
{
  echo '<title>Powder Van</title>'
  echo '<meta name="claude:viewport-fit-sides" content="cover">'
  echo '<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">'
  echo '<style>'; cat styles.css; echo '</style>'
  echo '<div id="root"></div>'
  echo '<script>window.PV_PREVIEW=true;'; cat data.js; echo '</script>'
  echo '<script>'; cat app.js; echo '</script>'
} > dist/preview.html
echo "wrote dist/preview.html"
