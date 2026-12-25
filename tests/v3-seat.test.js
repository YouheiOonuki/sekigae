'use strict';
// 席替えの画面の v3（yorozu-plans D2215 の 6・D2223・Q-2577）: 皮の順、並びは 名簿 → 座席表 → 席替えする → 設定、主のボタンは「席替えする」1 つ、
// 開いた時点で席を埋めない（押すまで引かない）、紙の字体は画面の皮に引きずられない
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = read('index.html'), css = read('style.css');
const at = (s) => { const i = html.indexOf(s); assert.ok(i > 0, s); return i; };

test('頭・面・脚が v3。分野の色は持たない', () => {
  assert.ok(at('href="./style.css"') < at('href="./skin-v3.css"'));
  assert.match(html, /<header class="v3-head">\s*<a class="v3-logo"/);
  assert.match(html, /<main class="v3-sheet">\s*<div class="v3-out">\s*<h1>/);
  assert.match(html, /<footer class="v3-foot">/);
  assert.doesNotMatch(html, /app-header|app-main|app-footer|data-field|→<\/a>/);
  assert.ok(html.includes('<script src="./screen-v3.js"></script>'), '探す窓の script');
});

test('並びは 名簿 → 座席表 → 席替えする → 席の並び → 条件 → 印刷 → 記録', () => {
  const order = ['id="h-people"', 'id="result-grid"', 'id="run"', 'id="d-layout"', 'id="d-cons"', 'id="d-print"', 'id="d-save"'].map(at);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});

test('見出しは「座席表」だけ。「席をタップで固定」は右の補足', () => {
  assert.match(html, /<h2 id="h-board"><span class="step">2<\/span>座席表<\/h2>\s*<p class="board-note">席をタップで固定<\/p>/);
});

test('主のボタンは「席替えする」だけ', () => {
  assert.deepEqual([...html.matchAll(/<button[^>]*btn-primary[^>]*>([^<]*)/g)].map((m) => m[1]), ['席替えする']);
});

test('紙は字体・行の高さ・角を自分で持つ', () => {
  const area = css.match(/\n\.print-area \{\n([^}]*)\}/)[1];
  for (const k of ['font-family:', 'line-height: 1.7', 'word-break: normal', '--radius: 6px']) assert.ok(area.includes(k), k);
});

let hasPw = true;
try { require.resolve('playwright'); } catch (e) { hasPw = false; }
// 本物の画面: NODE_PATH=<playwright を入れた node_modules> node --test tests/v3-seat.test.js
test('宴会: 1 枚に入らないテーブルは次の紙へ。どの席も紙から切れない', { skip: !hasPw && 'playwright が無い' }, async () => {
  const b = await require('playwright').chromium.launch();
  try {
    const p = await b.newPage();
    await p.route(/^https?:/, (r) => r.abort());
    const url = require('node:url').pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
    for (const [tables, seats, sheets] of [[3, 6, 1], [6, 8, 1], [2, 16, 1], [8, 8, 2], [4, 10, 2], [20, 16, 7]]) {
      await p.goto(url);
      await p.evaluate(([t, n]) => localStorage.setItem('sekigae_data', JSON.stringify({ current: 'g', groups: [{ id: 'g', name: '組', names: '青木\n井上', layout: { mode: 'party', party: { tables: Array.from({ length: t }, () => ({ name: '', seats: n })) } } }] })), [tables, seats]);
      await p.reload();
      await p.emulateMedia({ media: 'print' });
      const r = await p.evaluate(() => {
        const all = [...document.querySelectorAll('#print-area .sheet')];
        return { sheets: all.length, seats: document.querySelectorAll('#print-area .seat').length, heads: document.querySelectorAll('#print-area .p-head').length,
          over: Math.max(...all.map((s) => Math.max(...[...s.querySelectorAll('.tbl')].map((t) => t.getBoundingClientRect().bottom)) - s.querySelector('.p-body').getBoundingClientRect().bottom)) };
      });
      assert.deepEqual([r.sheets, r.heads, r.seats], [sheets, sheets, tables * seats], tables + '×' + seats);
      assert.ok(r.over <= 1, tables + '×' + seats + ': ' + r.over);
      await p.emulateMedia({ media: null });
    }
  } finally { await b.close(); }
});
