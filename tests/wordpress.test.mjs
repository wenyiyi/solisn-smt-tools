import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext, Script } from 'node:vm';

const read = path => readFileSync('wordpress/' + path, 'utf8');
const plugin = file => read('solisn-smt-tools/' + file);
const [hub, ...tools] = JSON.parse(read('pages.json'));
const source = read(hub.source);
const inline = html => html.match(/<script>([\s\S]*?)<\/script>/)[1];
const schema = html => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);

test('one directory, seven public URLs, matching links, schema and page assets', () => {
  const list = schema(source);
  assert.equal(list['@type'], 'CollectionPage');
  assert.equal(list.url, hub.url);
  assert.equal(list.mainEntity.numberOfItems, 7);
  const links = [...source.matchAll(/<a class="wbitem"[^>]*href="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(list.mainEntity.itemListElement.map(x => x.url), links);
  assert.equal(new Set(links).size, 7);
  assert.equal(tools.length, 7);
  assert.equal(source.match(/<h1>/g).length, 1);
  assert.doesNotMatch(source, /wp:uagb\/forms|solisn-inquiry-modal-style/);
  const php = plugin('solisn-smt-tools.php');
  assert.match(php, /^\s*\*\s*Version:\s*\d+\.\d+\.\d+\s*$/m);
  for (const page of tools) {
    assert.equal(page.url, hub.url + page.slug + '/');
    assert.ok(links.includes(page.url));
    const html = read(page.source);
    assert.match(html, /href="\/smt-tools\/#smt-tool-library"/);
    assert.ok(plugin('tool-sheets.css').includes('#post-' + page.id + '{'));
    assert.ok(read('solisn-floating-contact/contact.css').includes('.page-id-' + page.id));
    for (const [, code] of html.matchAll(/<script(?: id="[^"]*")?>([\s\S]*?)<\/script>/g)) {
      new Script(code, { filename: page.source });
    }
    const shortcode = html.match(/\[(solisn_\w+)\]/)?.[1];
    if (shortcode) {
      assert.ok(php.includes("add_shortcode('" + shortcode + "'"));
      assert.ok(read('solisn-tool-schema/solisn-tool-schema.php').includes(new URL(page.url).pathname));
    } else {
      const app = schema(html);
      assert.equal(app['@type'], 'WebApplication');
      assert.equal(app.url, page.url);
      assert.equal(app.description, page.excerpt);
      assert.equal(app.isAccessibleForFree, true);
    }
  }
});

test('task routes filter and reorder real directory entries, search and reset', () => {
  const entries = [...source.matchAll(/class="wbitem" data-n="(\d)" data-terms="([^"]+)" href="([^"]+)"/g)]
    .map(([, n, terms, href]) => {
      const nodes = { p: { textContent: 'description' }, small: {} };
      return { dataset: { n, terms }, href, textContent: href, querySelector: s => nodes[s] };
    });
  const buttons = Array.from({ length: 4 }, () => ({ setAttribute() {} }));
  const input = { value: '', focus() {} };
  const nodes = {
    '.wbviews': { children: buttons }, '.find input': input, '.find': {},
    '.guide': {}, '.nohits': {}, '.wbtop h2': {}, '.clear': {},
    '.wbitems': { children: entries, append(item) {
      entries.splice(entries.indexOf(item), 1);
      entries.push(item);
    } }
  };
  const document = { querySelector: () => ({ querySelector: selector => nodes[selector] }) };
  runInNewContext(inline(source), { document }, { timeout: 1500 });
  const visible = () => entries.filter(x => !x.hidden).map(x => new URL(x.href).pathname.split('/')[2]);
  const capacity = 'capacity-calculator', compare = 'machine-comparison', roi = 'equipment-roi-calculator';
  buttons[1].onclick();
  assert.deepEqual(visible(), [capacity, 'smt-line-configuration-planner', compare, roi]);
  buttons[2].onclick();
  assert.deepEqual(visible(), ['placement-speed-calculator', 'reflow-oven-calculator', capacity]);
  buttons[3].onclick();
  assert.deepEqual(visible(), [compare, roi, 'used-smt-inspection-checklist']);
  input.value = 'IRR';
  input.oninput();
  assert.deepEqual(visible(), [roi]);
  input.value = 'no matching tool';
  input.oninput();
  assert.equal(nodes['.nohits'].hidden, false);
  nodes['.clear'].onclick();
  assert.equal(visible().length, 7);
  assert.equal(input.value, '');
});

// Exercise production functions before the UI bootstrap runs.
function functions(file, end, names) {
  const js = plugin(file);
  const pos = js.indexOf(end);
  assert.ok(pos > 0, 'Missing UI boundary in ' + file);
  return runInNewContext(js.slice(0, pos) + '\nreturn {' + names + '};})();', {}, { timeout: 1500 });
}
const { capacity, requiredCapacity, inspection } =
  functions('tools.js', 'const el=(tag', 'capacity,requiredCapacity,inspection');
const { plan } = functions('planner.js', 'function matches(', 'plan');
const base = { parts: 250, panel: 2, hours: 8, change: 30, days: 1, eff: 75,
  yield: 99, sides: 1, printer: 15, oven: 150, spi: 0, aoi: 0,
  groups: [{ load: 250, machines: [25000, 20000] }] };

test('capacity includes parallel equipment, changeover, yield and limiting station', () => {
  assert.equal(capacity(base).daily, 1002);
  assert.equal(capacity({ ...base, printer: 60 }).bottlenecks[0], 'Printer');
  assert.throws(() => capacity({ ...base, parts: 300 }), /workloads/);
  assert.throws(() => requiredCapacity({ ...base, target: 100, change: 480 }), /Check/);
});

test('target and planner agree for two passes with equal workloads', () => {
  const v = { ...base, target: 3001, days: 3, sides: 2, front: 250, back: 250,
    length: 200, width: 100, cph: 45000, spi: 'yes', aoi: 'yes' };
  const p = plan(v);
  assert.equal(p.daily, 1001);
  assert.equal(p.cph, requiredCapacity(v).cph);
  assert.equal(p.machines, 3);
  assert.equal(p.stations.length, 7);
  assert.throws(() => plan({ ...v, back: 0 }), /Check/);
});

test('an unresolved or excluded critical inspection prevents readiness', () => {
  const ok = { critical: true, status: 'pass' };
  assert.equal(inspection([ok, { critical: false, status: 'na' }]).ready, true);
  for (const status of ['na', 'pending', 'fail']) {
    assert.equal(inspection([ok, { critical: true, status }]).ready, false);
  }
  assert.equal(inspection([]).ready, false);
  assert.throws(() => inspection([{ status: 'unknown' }]), /Invalid status/);
});
