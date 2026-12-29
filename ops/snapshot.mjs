import { createHash } from 'node:crypto';
import { appendFileSync, lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net';
import { setTimeout as pause } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const endpoint = 'https://smtmachinepro.com/wp-json/solisn-tools/v1/snapshot';
const baselinePath = 'ops/baseline.json';
const read = path => readFileSync(path, 'utf8');
const serialize = data => JSON.stringify(data, null, 2) + '\n';
export const digest = text => createHash('sha256').update(text).digest('hex');

function check(ok, message) {
  if (!ok) throw new Error(message);
}

export async function download() {
  const url = new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL);
  url.searchParams.set('audience', endpoint);
  const result = await fetch(url, {
    headers: { Authorization: 'Bearer ' + process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN },
    redirect: 'error', signal: AbortSignal.timeout(15000)
  });
  check(result.ok, 'GitHub identity unavailable: ' + result.status);
  const { value } = await result.json();
  check(typeof value === 'string' && value.length > 0, 'Missing GitHub identity');
  console.log('::add-mask::' + value);
  // Allow each address time to connect across regions. Never retry an access denial.
  setDefaultAutoSelectFamilyAttemptTimeout(5000);
  let response;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      response = await fetch(endpoint, {
        method: 'POST', headers: { 'X-Solisn-OIDC': value },
        redirect: 'error', signal: AbortSignal.timeout(30000)
      });
      if (response.status < 500 || attempt === 3) break;
      await response.body?.cancel();
    } catch (error) {
      if (attempt === 3) throw error;
    }
    console.log('Site temporarily unavailable. Retrying.');
    await pause(attempt * 2000);
  }
  check(response.ok, 'SMT snapshot unavailable: ' + response.status);
  const text = await response.text();
  check(text.length < 3000000, 'Snapshot size limit exceeded');
  try { return JSON.parse(text); } catch { throw new Error('Malformed SMT snapshot'); }
}

const sensitive = /wp:uagb\/forms|solisn-inquiry-modal-style|\[(?:contact-form|wpforms|gravityform)|-----BEGIN [^-]*PRIVATE KEY|github_pat_|gh[pousr]_[\w]{20}|AKIA[A-Z0-9]{16}|(?:password|api[_-]?key|client[_-]?secret|access[_-]?token|authorization|DB_PASSWORD|auth_key|private[_-]?key)["']?\s*[:=,]\s*["'][^"']+/i;
const keys = obj => Object.keys(obj).sort().join('|');
const rankFields = ['rank_math_title', 'rank_math_description', 'rank_math_focus_keyword'];

export function validate({ pages, files }, baseline, local) {
  const manifest = JSON.parse(local['pages.json']);
  check(Array.isArray(pages) && pages.length === 8 && manifest.length === 8, 'Expected eight pages');
  for (const [i, page] of pages.entries()) {
    check(keys(page) === 'excerpt|id|rankMath|slug|source|title|url' &&
      ['id','slug','source','url'].every(key => page[key] === manifest[i][key]), 'Unexpected page identity or fields');
    check(typeof page.title === 'string' && page.title.trim() && typeof page.excerpt === 'string' &&
      page.rankMath && !Array.isArray(page.rankMath) && typeof page.rankMath === 'object' &&
      Object.entries(page.rankMath).every(([k,v]) => rankFields.includes(k) && typeof v === 'string'), 'Invalid page metadata');
    const html = files[page.source];
    check(typeof html === 'string' && html.startsWith('<!-- wp:html -->') &&
      !/<!--\s*wp:(?!html\s)/i.test(html), 'Unexpected WordPress block');
    if (!i) check(html.indexOf('<!-- /wp:html -->') === html.length - 17, 'Extra directory content');
  }
  check(!Object.hasOwn(files, 'pages.json') && keys({ ...files, 'pages.json': '' }) === keys(baseline),
    'Unexpected or missing file');
  const source = { ...files, 'pages.json': serialize(pages) };
  const next = {};
  const changed = [];
  for (const path of Object.keys(baseline)) {
    const value = source[path];
    check(typeof value === 'string' && value.trim() && Buffer.byteLength(value) <= 524288 &&
      !value.includes('\0') && !sensitive.test(value), 'Blocked or invalid source: ' + path);
    check(digest(local[path]) === baseline[path], 'Repository changed independently: ' + path);
    next[path] = digest(value);
    if (next[path] !== baseline[path]) changed.push(path);
  }
  return { source, next, changed, checksum: digest(serialize(next)) };
}

async function main([mode, file]) {
  check(['fetch', 'test', 'confirm'].includes(mode), 'Unknown snapshot mode');
  const data = mode === 'test' ? JSON.parse(read(file)) : await download();
  const baseline = JSON.parse(read(baselinePath));
  const local = {};
  for (const path of Object.keys(baseline)) {
    const dest = 'wordpress/' + path;
    check(/^[\w.-]+(\/[\w.-]+)?$/.test(path) && !path.includes('..') &&
      lstatSync(dest).isFile() && lstatSync(dest.slice(0, dest.lastIndexOf('/'))).isDirectory(), 'Invalid destination');
    local[path] = read(dest);
  }
  const { source, next, changed, checksum } = validate(data, baseline, local);
  console.log('Verified 8 pages and ' + Object.keys(next).length + ' files. Changes: ' + (changed.join(', ') || 'none'));
  if (mode === 'fetch') {
    appendFileSync(process.env.GITHUB_OUTPUT, 'checksum=' + checksum + '\nchanged=' + Boolean(changed.length) + '\n');
    writeFileSync(file, JSON.stringify(data));
    return;
  }
  check(checksum === process.env.EXPECTED_CHECKSUM, 'Snapshot changed since fetch. Retry with a fresh run.');
  for (const path of changed) writeFileSync('wordpress/' + path, source[path]);
  if (changed.length) writeFileSync(baselinePath, serialize(next));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main(process.argv.slice(2));
}
