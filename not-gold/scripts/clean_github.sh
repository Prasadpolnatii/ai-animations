#!/usr/bin/env bash
# Delete the stored files of ONE render of this film on GitHub, after the film has been fetched.
#
#   bash scripts/clean_github.sh RUN_ID
#
# Never clear "all" stored files of the repository: other films keep their finished pieces there while they are being drawn.
set -euo pipefail
repo=$(git config --get remote.origin.url | sed -E 's#.*[:/]([^/]+/[^/.]+)(\.git)?$#\1#') run="${1:?give the number of the run}" mine=$(git branch --show-current)
IFS='|' read -r name branch status <<< "$(gh api "repos/$repo/actions/runs/$run" --jq '"\(.name)|\(.head_branch)|\(.status)"')"
{ [ "$name" = "Render a film" ] || [ "$name" = "Cast the voice" ]; } && [ "$branch" = "$mine" ] || { echo "run $run is \"$name\" on $branch: not ours, nothing deleted"; exit 1; }
[ "$status" = completed ] || { echo "run $run is still $status, nothing deleted"; exit 1; }
left() { gh api "repos/$repo/actions/runs/$run/artifacts?per_page=100" --jq "$1"; }
before=$(left .total_count)
for page in $(seq 20); do        # GitHub lists 100 at a time; a crew leaves about two files for every piece
  ids=$(left '.artifacts[].id'); [ -n "$ids" ] || break
  echo "$ids" | xargs -P 4 -I{} gh api -X DELETE "repos/$repo/actions/artifacts/{}" > /dev/null || true
done
echo "run $run: $before files, $(left .total_count) left"
