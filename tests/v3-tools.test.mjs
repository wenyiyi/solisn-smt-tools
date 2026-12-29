import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

// Run the shipped scripts. Model only the form and download APIs they use.
// Real browser tests still cover layout, keyboard navigation and printing.
function openTool(slug) {
  const html = readFileSync(`wordpress/pages/${slug}.html`, 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const controls = [];
  controls.namedItem = name => controls.find(c => c.name === name);

  function invalid(c) {
    return !c.value || +c.value < +c.min || +c.value > +c.max ||
      (c.step === '1' && !Number.isInteger(+c.value));
  }
  const form = {
    elements: controls, children: controls,
    checkValidity: () => !controls.some(invalid),
    querySelector: () => controls.find(invalid),
    get lastChild() { return { remove: () => controls.pop() }; },
    set innerHTML(markup) {
      controls.length = 0;
      this.insertAdjacentHTML('beforeend', markup);
    },
    insertAdjacentHTML(position, markup) {
      for (const [, attrs, choices] of markup.matchAll(/<input ([^>]+)>|<select>(.*?)<\/select>/g)) {
        if (attrs) {
          const c = {};
          for (const [, key, value] of attrs.matchAll(/([\w-]+)="([^"]*)"/g)) c[key] = value;
          c.getAttribute = key => c[key];
          c.validationMessage = 'Invalid value';
          controls.push(c);
        } else {
          const options = Array.from(choices.matchAll(/<option([^>]*)>(.*?)<\/option>/g),
            ([, tag, text]) => ({ value: tag.match(/value="([^"]*)"/)?.[1] ?? text, selected: tag.includes('selected') }));
          controls.push({ options, value: (options.find(o => o.selected) ?? options[0]).value });
        }
      }
    }
  };
  const output = { set textContent(message) { this.innerHTML = message; } };
  const save = {}, reset = {}, pdf = {};
  const nodes = { form, '.save': save, '.reset': reset, '.pdf': pdf, '.scroll': output };
  const root = { querySelector: s => s === 'select' ? controls[0] : nodes[s] };
  let download;
  const document = {
    querySelector: s => s === '.s7' ? root : null,
    body: { appendChild() {} },
    createElement: () => ({ click() { download = this; }, remove() {} })
  };
  const URL = { createObjectURL: blob => blob, revokeObjectURL() {} };
  runInNewContext(script, { document, URL, Blob, setTimeout: fn => fn() }, { timeout: 2000 });

  return {
    controls, save, reset,
    get result() { return output.innerHTML; },
    change(index, value) {
      const target = controls[index];
      target.value = String(value);
      form.oninput({ target });
    },
    async csv() {
      assert.equal(save.disabled, false, output.innerHTML);
      save.onclick();
      assert.equal(download.download, slug + '.csv');
      assert.equal(download.href.type, 'text/csv;charset=utf-8');
      return download.href.text();
    }
  };
}

test('ROI associates interleaved fields with the right equipment', async () => {
  const page = openTool('equipment-roi-calculator');
  assert.deepEqual(page.controls.slice(2, 4).map(c => c['aria-label']),
    ['New · Machine + installation', 'Used · Machine + installation']);
  assert.match(page.result, /\$33,982\.76.*\$51,206\.09/);
  page.change(3, 70000);
  assert.match(page.result, /\$33,982\.76.*\$41,206\.09/);
  const csv = await page.csv();
  assert.ok(csv.includes('"Used · Machine + installation","70000"'));
  assert.ok(csv.includes('"Annual net ($)","31000","27000"'));
  assert.ok(csv.includes('"Year 5 ($)","46000","32000"'));
  page.reset.onclick();
  assert.match(page.result, /\$51,206\.09/);
});

test('ROI handles a short horizon, no return and invalid years', async () => {
  const page = openTool('equipment-roi-calculator');
  page.change(0, 1);
  page.change(1, 0);
  assert.ok((await page.csv()).includes('"NPV ($)","-54000","-28000"'));
  assert.match(page.result, /Outside horizon/);
  const costs = page.controls.findIndex(c => c['aria-label'] === 'New · Added annual costs');
  page.change(costs, 60000); // Costs exceed savings and resale.
  assert.match(page.result, /No IRR/);
  page.change(0, 1.5);
  assert.equal(page.save.disabled, true);
  assert.match(page.result, /Years/);
});

test('reflow distinguishes panels and boards and scales with lane count', async () => {
  const page = openTool('reflow-oven-calculator');
  assert.match(page.result, /180 Panels\/h.*Below target/);
  page.change(4, 2);
  assert.match(page.result, /360 Panels\/h.*Meets nominal target/);
  const csv = await page.csv();
  assert.ok(csv.includes('"Boards/h","1440"'));
  assert.ok(csv.includes('"Heated travel (min)","4"'));
  page.change(2, 0);
  assert.equal(page.save.disabled, true);
  assert.doesNotMatch(page.result, /Infinity|NaN|360 Panels/);
});

test('placement speed separates stop losses and blocks invalid elapsed time', async () => {
  const page = openTool('placement-speed-calculator');
  const csv = await page.csv();
  assert.ok(csv.includes('"Effective CPH","32000"\r\n"Running CPH","36000"'));
  page.change(4, 90);
  assert.match(page.result, /Stopped time must be less/);
  assert.equal(page.save.disabled, true);
  page.change(4, 0);
  assert.ok((await page.csv()).includes('"Running CPH","32000"'));
});

test('comparison rejects duplicates and rebuilds model lists on group change', async () => {
  const page = openTool('machine-comparison');
  page.change(3, 2);
  assert.ok((await page.csv()).includes('"Model","GKG G9+","GKG G5+","GKG GT++"'));
  page.change(3, 1);
  assert.equal(page.save.disabled, true);
  assert.match(page.result, /different models/);
  page.change(0, 'Reflow ovens');
  assert.ok((await page.csv()).includes('"Heating length (mm)","2800","2200"'));
  page.change(0, 'Placement · speed');
  assert.equal(page.controls.length, 3); // Group + two models.
  assert.ok((await page.csv()).includes('"Optimum CPH","90,000","115,000"'));
});

test('all 24 comparison entries have distinct Solisn product sources', () => {
  const page = openTool('machine-comparison');
  const sources = new Set();
  for (const group of page.controls[0].options) {
    page.change(0, group.value);
    // The second model stays selected, so each pair covers a different first model.
    for (const model of page.controls[1].options) {
      if (model.value === page.controls[2].value) continue;
      page.change(1, model.value);
      assert.equal(page.save.disabled, false, page.result);
      const links = Array.from(page.result.matchAll(/<a href="([^"]+)"/g), m => m[1]);
      assert.equal(links.length, 2);
      for (const link of links) {
        assert.match(link, /^https:\/\/smtmachinepro\.com\/product\/[\w-]+\/$/);
        sources.add(link);
      }
    }
  }
  assert.equal(sources.size, 24);
});
