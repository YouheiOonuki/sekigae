// 範囲の数を、HTML の属性・使い方の文・画面の文・README で、芯（calc.js の LIMITS・SLIPS_PER_SHEET）と突き合わせる（Q-422。Q-366 の型）
// HTML の属性と文は直書きのまま持ち、ここで芯と結ぶ。芯は変えない側。文を書き換えたら、ここの拾い方も合わせる
// main.js は芯から取る（C.LIMITS・C.SLIPS_PER_SHEET）ので、直書きが戻っていないかも見る
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../calc.js');
const TEXT = require('../text.js');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const INDEX = read('index.html');
const GUIDE = read('guide.html');
const README = read('README.md');
const MAIN = read('main.js');
const L = C.LIMITS;

function inputAttr(id, name) {
  const tag = INDEX.match(new RegExp(`<input[^>]*\\bid="${id}"[^>]*>`));
  assert.ok(tag, `index.html に #${id} が無い`);
  const m = tag[0].match(new RegExp(`\\b${name}="(\\d+)"`));
  assert.ok(m, `#${id} に ${name} が無い`);
  return Number(m[1]);
}
// 文の中の数を拾う。見つからなければ落とす（件数も見る）
function numsIn(text, re, where, count) {
  const found = [...text.matchAll(re)].map((m) => m.slice(1).map(Number));
  assert.equal(found.length, count, `${where}: ${re} の数`);
  return found;
}

test('HTML の属性: 人数の欄は 1〜LIMITS.people、印刷の見出しは LIMITS.printTitle 字まで', () => {
  assert.equal(inputAttr('count', 'min'), 1);
  assert.equal(inputAttr('count', 'max'), L.people);
  assert.equal(inputAttr('print-title', 'maxlength'), L.printTitle);
});

test('使い方と画面の文: 記録の回数は LIMITS.history、くじ用紙は SLIPS_PER_SHEET 枚', () => {
  for (const [n] of numsIn(GUIDE, /記録は (\d+) 回分/g, 'guide.html（構造化データと本文）', 2)) assert.equal(n, L.history);
  for (const [n] of numsIn(INDEX, /新しい順・(\d+) 件まで/g, 'index.html', 1)) assert.equal(n, L.history);
  for (const [n] of numsIn(GUIDE, /1 枚に (\d+) 枚/g, 'guide.html', 1)) assert.equal(n, C.SLIPS_PER_SHEET);
});

test('text.js の文: クラス・グループの上限は LIMITS.groups', () => {
  const msg = JSON.stringify(TEXT).match(/クラス・グループは (\d+) 個まで/);   // text.js の形に依らず、文そのものを探す
  assert.ok(msg, 'text.js に「クラス・グループは N 個まで」が無い');
  assert.equal(Number(msg[1]), L.groups);
});

test('README: 席の並び・人数・記録・くじ用紙・保存の数は芯と同じ', () => {
  const [[c0, c1, r0, r1]] = numsIn(README, /横 (\d+)〜(\d+) 列 × 前後 (\d+)〜(\d+) 行/g, 'README', 1);
  assert.deepEqual([c0, c1, r0, r1], [1, L.cols, 1, L.rows]);
  const [[t, s0, s1]] = numsIn(README, /テーブル (\d+) 卓まで、1 卓 (\d+)〜(\d+) 席/g, 'README', 1);
  assert.deepEqual([t, s0, s1], [L.tables, 1, L.tableSeats]);
  assert.equal(numsIn(README, /(\d+) 人まで/g, 'README', 1)[0][0], L.people);
  assert.equal(numsIn(README, /記録（(\d+) 回分/g, 'README', 1)[0][0], L.history);
  assert.equal(numsIn(README, /1 枚 (\d+) 枚/g, 'README', 1)[0][0], C.SLIPS_PER_SHEET);
  assert.equal(numsIn(README, /（(\d+) 個まで）/g, 'README', 1)[0][0], L.groups);
});

test('main.js は名前・見出し・名簿の字数とくじ用紙の数を芯から取る（直書きの slice・maxLength・per が無い）', () => {
  assert.doesNotMatch(MAIN, /\.slice\(0, \d+\)/);
  assert.doesNotMatch(MAIN, /maxLength = \d/);
  assert.doesNotMatch(MAIN, /per = \d/);
  assert.equal((MAIN.match(/C\.LIMITS\.groupName/g) || []).length, 2);
  assert.equal((MAIN.match(/C\.LIMITS\.printTitle/g) || []).length, 2);
});

test('芯で切る: グループ名・テーブル名は LIMITS の字数まで', () => {
  const g = C.normalizeGroup({ name: 'あ'.repeat(L.groupName + 5) }, 0);
  assert.equal(g.name.length, L.groupName);
  const lay = C.normalizeLayout({ mode: 'party', party: { tables: [{ name: 'い'.repeat(L.tableName + 5), seats: 4 }] } });
  assert.equal(lay.party.tables[0].name.length, L.tableName);
  assert.equal(C.normalizeGroup({ names: 'x'.repeat(L.namesChars + 5) }, 0).names.length, L.namesChars);
});
