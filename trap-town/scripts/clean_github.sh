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
n=0; for id in $(gh api "repos/$repo/actions/runs/$run/artifacts?per_page=100" --jq '.artifacts[].id'); do gh api -X DELETE "repos/$repo/actions/artifacts/$id" > /dev/null && n=$((n + 1)); done; echo "run $run: $n files deleted"
