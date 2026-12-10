const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const script = fs.readFileSync(path.join(__dirname, '../yt-series-forge.user.js'), 'utf8');
const core = fs.readFileSync(path.join(__dirname, '../../../lib/yt-core/yt-core-lib-1.4.0.js'), 'utf8');

function setup(t, { titles = [], settings = {}, url = 'https://www.youtube.com/playlist?list=fixture', sidebar = false, modern = false } = {}) {
  const dom = new JSDOM('', { url, runScripts: 'outside-only' });
  t.after(() => dom.window.close());
  const w = dom.window;
  const storage = new Map([['ytk.settings', settings]]);
  const menus = [];
  const forbiddenCalls = [];
  function forbidden(name) {
    return () => { forbiddenCalls.push(name); throw new Error('Unexpected gap-report side effect: ' + name); };
  }
  t.after(() => assert.deepEqual(forbiddenCalls, [], 'Gap reports must not call network, AI, or playlist writes'));
  w.GM_getValue = key => storage.get(key);
  w.GM_setValue = (key, value) => storage.set(key, value);
  w.GM_registerMenuCommand = (label, run) => menus.push({ label, run });
  w.GM_xmlhttpRequest = () => assert.fail('No network calls allowed in gap reports');
  w.fetch = () => assert.fail('No fetch allowed in gap reports');
  w.alert = () => {};
  w.confirm = () => assert.fail('Gap report must not request write confirmation');
  w.eval(core);
  function rows(list = titles) {
    const root = w.document.createElement(sidebar ? 'ytd-playlist-panel-renderer' : 'ytd-playlist-video-list-renderer');
    list.forEach((title, i) => {
      const node = w.document.createElement(modern ? 'yt-lockup-view-model' : sidebar ? 'ytd-playlist-panel-video-renderer' : 'ytd-playlist-video-renderer');
      if (modern && i % 2 === 0) {
        node.data = { lockupViewModel: { contentId: 'abcdefghijk', metadata: { lockupMetadataViewModel: { title: { content: title } } } } };
      } else {
        const a = w.document.createElement('a');
        if (modern) {
          const metadata = w.document.createElement('yt-lockup-metadata-view-model');
          const h = w.document.createElement('h3');
          h.append(a); metadata.append(h); node.append(metadata);
        } else { a.id = 'video-title'; node.append(a); }
        a.textContent = title;
      }
      root.append(node);
    });
    w.document.body.append(root);
    return root;
  }
  if (titles.length) rows();
  w.eval(script);
  function button(text) { return [...w.document.querySelectorAll('button')].find(b => b.textContent === text); }
  function report() {
    const action = button('Series gaps');
    assert.ok(action, 'Series gaps action must be available in the shared toolbar');
    action.click();
    const panel = w.document.querySelector('.ytk2-panel');
    assert.ok(panel, 'Gap report must use the shared panel');
    return panel.textContent;
  }
  return { w, storage, menus, button, report, rows };
}

test('observed range reports missing and duplicate numbers without guessing episode 1 or writing', t => {
  const h = setup(t, { titles: ['Episode 2', 'Episode 4', 'Episode 4 reupload'] });
  const text = h.report();
  assert.match(text, /Missing: 3/);
  assert.doesNotMatch(text, /Missing: 1/);
  assert.match(text, /Duplicate numbers: 4/);
  assert.match(text, /E4 — Episode 4 reupload/);
  assert.match(text, /Loaded rows only/);
  h.report();
  assert.equal(h.w.document.querySelectorAll('.ytk2-panel').length, 1);
});

test('season restarts and unknown seasons are separate by default', t => {
  const h = setup(t, { titles: ['S1E2', 'S1E4', 'S2E2', 'S2E3', 'Episode 7', 'Episode 9'] });
  const text = h.report();
  assert.match(text, /Season 1/); assert.match(text, /Season 2/); assert.match(text, /Season unknown/);
  assert.match(text, /Missing: 3/); assert.match(text, /Missing: 8/);
  assert.doesNotMatch(text, /Duplicate numbers/);
});

test('disabling season grouping explicitly combines repeated episode numbers', t => {
  const h = setup(t, { titles: ['S1E2', 'S1E4', 'S2E2'], settings: { seriesGapBySeason: false } });
  assert.match(h.report(), /All episodes.*Missing: 3.*Duplicate numbers: 2/);
});

test('insufficient numbered data never produces a clean report and counts unparseable titles', t => {
  const h = setup(t, { titles: ['Episode 2', 'Episode 4', 'Trailer', 'Behind the scenes'] });
  const text = h.report();
  assert.match(text, /at least 3/);
  assert.match(text, /Without an episode number2/);
  assert.doesNotMatch(text, /Every in-range|No gaps/);
});

test('duplicate details stop at twelve and unnumbered details are optional', t => {
  const titles = Array.from({ length: 15 }, (_, i) => 'Episode 4 copy ' + i).concat('Trailer');
  const h = setup(t, { titles, settings: { seriesGapShowUnnumbered: true } });
  const text = h.report();
  assert.equal((text.match(/E4 —/g) || []).length, 12);
  assert.match(text, /3 more duplicate rows/);
  assert.match(text, /Trailer/);
  assert.equal(setup(t, { titles }).report().includes('Trailer'), false);
});

test('minimum numbered setting is clamped to 2 through 50', t => {
  assert.match(setup(t, { titles: ['Episode 2', 'Episode 4'], settings: { seriesGapMinTitles: 1 } }).report(), /Missing: 3/);
  const titles = Array.from({ length: 50 }, (_, i) => 'Episode ' + (i + 2));
  assert.match(setup(t, { titles, settings: { seriesGapMinTitles: 100 } }).report(), /Every in-range/);
});

test('modern data and DOM lockup rows are read without including unrelated recommendations', t => {
  const h = setup(t, { titles: ['Episode 2', 'Episode 4', 'Episode 4 reupload'], modern: true });
  const outside = h.w.document.createElement('ytd-playlist-video-renderer');
  outside.textContent = 'Episode 3'; h.w.document.body.append(outside);
  assert.match(h.report(), /Rows loaded3.*Missing: 3.*Duplicate numbers: 4/);
});

test('watch sidebar mounts after SPA events only once and rejects non-playlist pages', t => {
  const h = setup(t, { url: 'https://www.youtube.com/watch?v=abcdefghijk', sidebar: true });
  assert.equal(h.button('Series gaps'), undefined);
  const root = h.rows(['Episode 2', 'Episode 4', 'Episode 4']);
  for (const event of ['yt-navigate-finish', 'yt-page-data-updated', 'yt-navigate-finish']) h.w.document.dispatchEvent(new h.w.Event(event));
  assert.equal([...h.w.document.querySelectorAll('button')].filter(b => b.textContent === 'Series gaps').length, 1);
  assert.match(h.report(), /Missing: 3/);
  root.remove(); h.w.Ytk.closePanel();
  h.button('Series gaps').click();
  assert.equal(h.w.document.querySelector('.ytk2-panel'), null);
  assert.match(h.w.document.getElementById('ytk2-toast').textContent, /Open a playlist/);
});

test('one Settings menu exposes gap action and saves both Forge and gap settings through real core', t => {
  const h = setup(t, { titles: ['Episode 2', 'Episode 4', 'Episode 4'], settings: { unrelated: 'preserve', seriesGapBySeason: true } });
  assert.equal(h.menus.length, 1); assert.equal(h.menus[0].label, 'Settings…');
  h.menus[0].run();
  assert.ok(h.button('Series gaps'));
  function change(label, value) {
    const wrap = [...h.w.document.querySelectorAll('label')].find(el => el.textContent.includes(label));
    assert.ok(wrap, label);
    const input = wrap.querySelector('input');
    if (input.type === 'checkbox') input.checked = value; else input.value = value;
    input.dispatchEvent(new h.w.Event(input.type === 'checkbox' ? 'change' : 'input'));
  }
  change('Minimum numbered titles', 2);
  change('Group by season', false);
  change('List titles with no episode number', true);
  change('Minimum episodes a channel', 5);
  h.button('Save').click();
  const saved = h.storage.get('ytk.settings');
  assert.equal(saved.seriesGapMinTitles, 2);
  assert.equal(saved.seriesGapBySeason, false);
  assert.equal(saved.seriesGapShowUnnumbered, true);
  assert.equal(saved.unrelated, 'preserve');
  assert.equal(h.storage.get('ytk.forge').minEpisodes, 5);
  h.menus[0].run();
  const action = [...h.w.document.querySelectorAll('.yts-card button')].find(b => b.textContent === 'Series gaps');
  assert.ok(action); action.click();
  assert.match(h.w.document.querySelector('.ytk2-panel').textContent, /All episodes/);
});

test('disabled gap feature does not disable Forge settings or enable gap reporting', t => {
  const h = setup(t, { titles: ['Episode 2', 'Episode 4', 'Episode 4'], settings: { features: { seriesGap: false } } });
  assert.equal(h.button('Series gaps'), undefined);
  h.menus[0].run();
  assert.ok(h.button('Forge a series now'));
  assert.equal(h.button('Series gaps'), undefined);
});
