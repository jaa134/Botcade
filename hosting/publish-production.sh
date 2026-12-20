#!/usr/bin/env bash
# Publish only the checked artifact. Hostinger follows this independent history.
set -euo pipefail

release="$PWD/.output/public"
source_commit=$(git rev-parse HEAD)
if [[ $source_commit != "${GITHUB_SHA:?Missing source commit}" ]]; then
  echo "::error::The checkout differs from the tested commit." >&2
  exit 1
fi
node hosting/verify-release.mjs "$release"

# An empty index keeps source files out and drops obsolete generated assets.
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
git_dir=$(git rev-parse --absolute-git-dir)
tree=$(
  export GIT_INDEX_FILE="$work/index" GIT_DIR="$git_dir" GIT_WORK_TREE="$release"
  cd "$release"
  git read-tree --empty
  git -c core.autocrlf=false add --force --all -- .
  git write-tree
)

# An absent branch is expected once. A failed lookup must stop the release.
existing=$(git ls-remote origin refs/heads/production)
previous=""
if [[ -n $existing ]]; then
  git fetch --no-tags --depth=1 origin refs/heads/production
  previous=$(git rev-parse FETCH_HEAD)
  if git cat-file -e "$previous:package.json" 2>/dev/null; then
    echo "::error::The production branch contains source code. Review it before publishing." >&2
    exit 1
  fi
fi
latest=$(git ls-remote --exit-code origin refs/heads/main | cut -f1)
if [[ $source_commit != "$latest" ]]; then
  echo "::error::A newer commit is on main. Publish its verified build instead." >&2
  exit 1
fi
if [[ -n $previous && $(git rev-parse "$previous^{tree}") == "$tree" ]]; then
  echo "The verified site is already on production."
  exit 0
fi

# A root commit bootstraps production. Subsequent releases are fast-forwards.
args=("$tree")
if [[ -n $previous ]]; then args+=(-p "$previous"); fi
commit=$(git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' \
  commit-tree "${args[@]}" -m "Publish Botcade ${source_commit:0:7}" -m "Source: $source_commit")
git push origin "$commit:refs/heads/production"
echo "Published $commit to production."
if [[ -z $previous ]]; then
  echo "Connect Hostinger to the new production branch. Set HOSTINGER_URL to verify subsequent releases."
  if [[ -n ${GITHUB_OUTPUT:-} ]]; then echo "first_release=true" >> "$GITHUB_OUTPUT"; fi
  if [[ -n ${GITHUB_STEP_SUMMARY:-} ]]; then
    echo 'The first release is ready. [Connect Hostinger to production](https://github.com/jaa134/Botcade/blob/main/README.md#deploy). Set HOSTINGER_URL to verify subsequent releases.' >> "$GITHUB_STEP_SUMMARY"
  fi
fi
