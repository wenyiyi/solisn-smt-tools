import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import test from 'node:test';

function fixture(t) {
  const home = mkdtempSync(tmpdir() + '/solisn-release-');
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const cwd = home + '/work';
  const env = { HOME: home, PATH: home + ':' + process.env.PATH, GIT_ALLOW_PROTOCOL: 'file' };
  const git = (...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8', stdio: 'pipe' }).trim();
  const remote = ref => git('--git-dir=../origin.git', 'rev-parse', ref);
  const read = file => readFileSync(cwd + '/' + file, 'utf8');
  const write = (file, text) => writeFileSync(cwd + '/' + file, text, { mode: 0o755 });
  mkdirSync(cwd);
  git('init', '--bare', '-b', 'main', '../origin.git');
  git('clone', '../origin.git', '.');
  git('config', 'user.name', 'Fixture');
  git('config', 'user.email', 'fixture@example.org');
  mkdirSync(cwd + '/ops');
  mkdirSync(cwd + '/wordpress');
  copyFileSync('ops/release.sh', cwd + '/ops/release.sh');
  write('README.md', '**Version 3.0.0**\n');
  write('CHANGELOG.md', '# Changelog\n\n## 3.0.0\n');
  write('wordpress/pages.json', '[]\n');
  write('ops/baseline.json', '{}\n');
  git('add', '.');
  git('commit', '-m', 'Initial release');
  git('tag', 'v3.0.0');
  git('push', 'origin', 'main', '--tags');
  git('checkout', '--detach');
  write('../v3.0.0', 'published');
  write('../gh', `#!/bin/bash
set -eu
case "$1 $2" in
  "release view") test -f "$HOME/$3" ;;
  "release create")
    [[ " $* " == *" --verify-tag "* ]]
    test "$(git --git-dir=../origin.git rev-parse "$3^{commit}")" = "$(git rev-parse HEAD)"
    test "$(git --git-dir=../origin.git rev-parse main)" = "$(git rev-parse HEAD)"
    echo "$3" >> "$HOME/attempts"
    if test -f "$HOME/fail"; then rm "$HOME/fail"; exit 1; fi
    touch "$HOME/$3" ;;
  *) exit 2 ;;
esac
`);
  const change = () => {
    write('wordpress/pages.json', '[{"title":"Updated"}]\n');
    write('ops/baseline.json', '{"version":2}\n');
  };
  const release = () => execFileSync('bash', ['ops/release.sh'], {
    cwd, env: { ...env, GITHUB_SHA: git('rev-parse', 'HEAD') }, stdio: 'pipe'
  });
  return { git, remote, read, write, change, release };
}

test('one change publishes one patch, unchanged runs do nothing', t => {
  const { git, remote, read, change, release } = fixture(t);
  release();
  assert.equal(remote('main'), remote('v3.0.0'));
  change();
  release();
  release();
  assert.equal(read('../attempts'), 'v3.0.1\n');
  assert.equal(remote('main'), remote('v3.0.1^{commit}'));
  assert.equal(git('show', 'HEAD:wordpress/pages.json'), '[{"title":"Updated"}]');
  assert.equal(git('show', 'HEAD:ops/baseline.json'), '{"version":2}');
  assert.match(git('show', 'HEAD:README.md'), /\*\*Version 3\.0\.1\*\*/);
  assert.match(git('show', 'HEAD:CHANGELOG.md'), /^## 3\.0\.1\b/m);
});

test('failed publication retries the already pushed tag without another commit', t => {
  const { remote, read, write, change, release } = fixture(t);
  change();
  write('../fail', '');
  assert.throws(release);
  const pushed = remote('main');
  assert.equal(pushed, remote('v3.0.1^{commit}'));
  release();
  assert.equal(remote('main'), pushed);
  assert.equal(read('../attempts'), 'v3.0.1\nv3.0.1\n');
});

test('a rejected tag leaves main unchanged', t => {
  const { remote, write, change, release } = fixture(t);
  write('../origin.git/hooks/update', '#!/bin/bash\n[[ "$1" != refs/tags/* ]]\n');
  change();
  assert.throws(release);
  assert.equal(remote('main'), remote('v3.0.0'));
});
