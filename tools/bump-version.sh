#!/bin/sh
# Sets the display's version number everywhere it appears:
#   - APP_VERSION in index.html (shown in the corner of the home screen)
#   - ?v=N on every file link in index.html, so the iPad loads a matching
#     set of files after an update, never a mix of old and new
#   - version.txt, which the iPad checks to spot that an update exists
#
# Usage, from the project folder:  sh tools/bump-version.sh 7
set -e
cd "$(dirname "$0")/.."
NEW="$1"
case "$NEW" in
  ''|*[!0-9]*) echo "Give a whole number, e.g. sh tools/bump-version.sh 7"; exit 1 ;;
esac
sed -i '' -E "s/(\.(js|css))(\?v=[0-9]+)?\"/\1?v=$NEW\"/g" index.html
sed -i '' -E "s/var APP_VERSION = \"[0-9]+\"/var APP_VERSION = \"$NEW\"/" index.html
printf '%s\n' "$NEW" > version.txt
echo "Version is now $NEW"
