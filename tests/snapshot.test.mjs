import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { download, validate } from '../ops/snapshot.mjs';

const read = path => readFileSync(path, 'utf8');
const baseline = JSON.parse(read('ops/baseline.json'));
const local = Object.fromEntries(Object.keys(baseline).map(path => [path, read('wordpress/' + path)]));
const { 'pages.json': manifest, ...files } = local;
const site = { files, pages: JSON.parse(manifest) };

test('retry a temporary connection failure but stop on an access denial', async t => {
  const env = process.env;
  process.env = { ...env, ACTIONS_ID_TOKEN_REQUEST_URL: 'https://example.invalid/token' };
  t.after(() => { process.env = env; });
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.redirect, 'error');
    if (url instanceof URL) return Response.json({ value: 'fixture' });
    requests++;
    if (requests === 1) throw new TypeError('network timeout');
    if (requests === 2) return Response.json({ files: {} });
    return new Response(null, { status: 403 });
  });
  assert.deepEqual(await download(), { files: {} });
  await assert.rejects(download(), /403/);
  assert.equal(requests, 3);
});

test('the committed snapshot is a no-op and one edit changes one digest', () => {
  const original = validate(site, baseline, local);
  assert.deepEqual(original.changed, []);
  const edited = structuredClone(site);
  const css = 'solisn-smt-tools/tools.css';
  edited.files[css] += '\n/* Example */\n';
  const candidate = validate(edited, baseline, local);
  assert.deepEqual(candidate.changed, [css]);
  assert.notEqual(candidate.checksum, original.checksum);
  assert.deepEqual(validate(edited, candidate.next, candidate.source).changed, []);
});

test('page metadata changes are tracked without exporting arbitrary WordPress fields', () => {
  const edited = structuredClone(site);
  edited.pages[1].rankMath.rank_math_title = 'Edited public title';
  assert.deepEqual(validate(edited, baseline, local).changed, ['pages.json']);
  edited.pages[1].rankMath.private = 'excluded';
  assert.throws(() => validate(edited, baseline, local), /metadata/);
});

test('incomplete sets, redirects, extra blocks, credentials and independent edits stop sync', () => {
  for (const edit of [
    s => s.pages.pop(),
    s => s.pages[1].url = 'https://example.org/',
    s => delete s.files[s.pages[2].source],
    s => s.files['../README.md'] = 'unexpected',
    s => s.files[s.pages[0].source] += '\n<!-- wp:html -->extra<!-- /wp:html -->',
    s => s.files[s.pages[3].source] += '<!-- wp:uagb/forms -->',
    s => s.files['solisn-smt-tools/tools.js'] += 'const api_key = "fixture";'
  ]) {
    const edited = structuredClone(site);
    edit(edited);
    assert.throws(() => validate(edited, baseline, local));
  }
  assert.throws(() => validate(site, baseline, { ...local, 'pages.json': manifest + '\n' }), /independently/);
});
