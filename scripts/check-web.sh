#!/bin/sh
# Run from the repository root. Keep the isolated home for diagnosis on failure.
set -eu
cli=${1:?Provide the absolute host CLI path}
pkg=${2:?Provide the absolute release archive path}
case "$cli" in /*) ;; *) exit 2 ;; esac
case "$pkg" in /*.tgz) ;; *) exit 2 ;; esac
node scripts/audit-release.mjs "$pkg"
shasum -a 256 "$pkg"
DSH_HOME=$(mktemp -d /tmp/dsh-web-check.XXXXXXXX)
export DSH_HOME
unset SEARXNG_BASE_URL DEEPSEEK_API_KEY
echo "DSH_HOME=$DSH_HOME"
node "$cli" plugin --profile web add "$pkg"
profile="$DSH_HOME/profiles/web"
mkdir "$DSH_HOME/archive"
tar -xzf "$pkg" -C "$DSH_HOME/archive"
installed="$profile/node_modules/dsh-search-proxy"
(cd "$DSH_HOME/archive/package" && find . -type f -exec sh -ec '
  dest=$1
  shift
  for file do cmp "$file" "$dest/$file"; done
' sh "$installed" {} +)
# Let the foreground host handle terminal interrupts without ending this script.
trap ':' INT
for round in 1 2; do
  echo "Web $round/2. Complete the card checks, then stop Web with Ctrl-C."
  node "$cli" web --no-open --port 0 --host 127.0.0.1 || {
    status=$?
    [ "$status" = 130 ] || exit "$status"
  }
done
trap - INT
# Preserve edits made during acceptance, including the host welcome preference.
cp "$profile/cordis.patch.yml" "$DSH_HOME/before.yml"
node "$cli" plugin --profile web remove dsh-search-proxy
cmp "$DSH_HOME/before.yml" "$profile/cordis.patch.yml"
echo "Removal preserved the saved patch. Retained temporary home: $DSH_HOME"
