#!/usr/bin/env bash
set -euo pipefail

[[ $(git rev-parse HEAD) == "$GITHUB_SHA" ]]
[[ $(git ls-remote origin refs/heads/main | cut -f1) == "$GITHUB_SHA" ]] || {
  echo "main moved. Start a fresh sync." >&2
  exit 1
}
latest=$(git tag --list --sort=-version:refname | grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' | sed -n '1p')
[[ -n "$latest" ]]
git merge-base --is-ancestor "$latest" HEAD

publish() {
  local tag=$1
  git show "$tag:CHANGELOG.md" | awk '/^## / {section++} section == 1' |
    gh release create "$tag" --verify-tag --title "Solisn SMT Tools $tag" --latest --notes-file -
}

# If Git and the Releases API succeeded separately, retry only the missing release.
if [[ $(git log -1 --format=%s "$latest") == "Sync SMT tools $latest" &&
      $(git log -1 --format=%an "$latest") == "github-actions[bot]" ]] &&
   ! gh release view "$latest" >/dev/null 2>&1; then
  publish "$latest"
fi
if git diff --quiet -- wordpress/; then
  echo 'No tool changes. Keeping the current version.'
  exit 0
fi

version=$(node -e 'const v=process.argv[1].slice(1).split("."); v[2]++; console.log(v.join("."))' "$latest")
tag="v$version"
day=$(TZ=Asia/Shanghai date +%F)
grep -Fxq '# Changelog' CHANGELOG.md
grep -Fq "**Version ${latest#v}**" README.md
sed -i -E "s/\\*\\*Version [0-9]+\\.[0-9]+\\.[0-9]+\\*\\*/**Version $version**/" README.md
{
  printf '# Changelog\n\n## %s — %s\n\n' "$version" "$day"
  printf 'Synced the following sources from the [live tools](https://smtmachinepro.com/smt-tools/) after regression tests passed.\n\n'
  git diff --name-only -- wordpress/ | sed 's/^/- /'
  tail -n +2 CHANGELOG.md
} > CHANGELOG.next
mv CHANGELOG.next CHANGELOG.md

git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git add -u -- wordpress/ ops/baseline.json README.md CHANGELOG.md
git commit -m "Sync SMT tools $tag"
git tag "$tag"
git push --atomic origin HEAD:refs/heads/main "refs/tags/$tag"
publish "$tag"
