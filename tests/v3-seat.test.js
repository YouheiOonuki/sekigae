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
  const p = css.slice(css.indexOf('@media print {', css.indexOf('@page')));
  const area = p.match(/\.print-area \{([^}]*)\}/)[1];
  for (const k of ['font-family:', 'line-height: 1.7', 'word-break: normal', '--radius: 6px']) assert.ok(area.includes(k), k);
});
