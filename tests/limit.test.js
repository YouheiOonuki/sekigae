// クラス・グループの上限の知らせ（D578、yorozu-plans QUEUE Q-717）: alert( で出さず、押したボタンの行のすぐ後の p.field-error に同じ字で出す
// main.js の limitMsg をそのまま切り出し、偽の要素で、出す・消すを見る（テストに DOM は無い）
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../calc.js');
const TEXT = require('../text.js');

const ROOT = path.join(__dirname, '..');
const MAIN = fs.readFileSync(path.join(ROOT, 'main.js'), 'utf8');
const INDEX = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const U = TEXT.ui;

function loadLimitMsg() {
  const m = MAIN.match(/\n  function limitMsg\(id, on\) \{[\s\S]*?\n  \}\n/);
  assert.ok(m, 'main.js に limitMsg が無い');
  const els = { 'group-limit': { textContent: '', hidden: true }, 'shared-limit': { textContent: '', hidden: true } };
  const fn = new Function('$', 'U', m[0] + '\nreturn limitMsg;')((id) => els[id], U);
  return { fn, els };
}

test('上限の判定: 29 個までは足せる、30 個で止める', () => {
  assert.equal(C.LIMITS.groups, 30);
  assert.equal(C.groupsFull(29), false);
  assert.equal(C.groupsFull(30), true);
  assert.equal(C.groupsFull(31), true);
});

test('main.js は alert( を呼ばない', () => {
  assert.equal((MAIN.match(/\balert\(/g) || []).length, 0);
});

test('知らせの字は今のまま（1 字も変えない）', () => {
  assert.equal(U.groupLimit, 'クラス・グループは 30 個までです。使わないものを削除してください。');
});

test('置き場: 押したボタンの行のすぐ後に p.field-error（role="alert"、空の間は hidden）', () => {
  assert.match(INDEX, /id="group-delete"[^>]*>削除<\/button>\s*<\/p>\s*<p id="group-limit" class="field-error" role="alert" hidden><\/p>/);
  assert.match(INDEX, /<a class="btn" href="\.\/">自分の席替えを新しく作る<\/a>\s*<\/p>\s*<p id="shared-limit" class="field-error" role="alert" hidden><\/p>\s*<\/div>/);
});

test('limitMsg: 上限なら同じ字を出し、外れたら空にして隠す', () => {
  const { fn, els } = loadLimitMsg();
  assert.equal(fn('group-limit', C.groupsFull(30)), true);
  assert.equal(els['group-limit'].textContent, U.groupLimit);
  assert.equal(els['group-limit'].hidden, false);
  assert.equal(fn('group-limit', C.groupsFull(29)), false);
  assert.equal(els['group-limit'].textContent, '');
  assert.equal(els['group-limit'].hidden, true);
  fn('shared-limit', true);
  assert.equal(els['shared-limit'].textContent, U.groupLimit);
  assert.equal(els['group-limit'].hidden, true, 'ほかの置き場には出さない');
});

test('main.js の結び: 2 つのボタンは上限なら止め、上限を外れた描画で両方を消す', () => {
  assert.match(MAIN, /\$\('group-new'\)\.addEventListener\('click', function \(\) \{\n    if \(limitMsg\('group-limit', C\.groupsFull\(data\.groups\.length\)\)\) return;/);
  assert.match(MAIN, /\$\('shared-save'\)\.addEventListener\('click', function \(\) \{\n    if \(!sharedGroup\) return;\n    if \(limitMsg\('shared-limit', C\.groupsFull\(data\.groups\.length\)\)\) return;/);
  assert.match(MAIN, /if \(!C\.groupsFull\(data\.groups\.length\)\) \{ limitMsg\('group-limit', false\); limitMsg\('shared-limit', false\); \}/);
});
