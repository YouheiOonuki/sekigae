// バックアップを読んだ中身の正規化など、この repo だけの確かめ。形の確かめは共通の本体（同じフォルダの backup.test.js。値は backup.values.json）にある（yorozu-plans 7.271）。
const test = require('node:test');
const assert = require('node:assert/strict');
const { buildBackup, parseBackup, normalizeData, newGroup, addHistory } = require('../calc.js');
const TEXT = require('../text.js');
const msg = (r) => TEXT.backup(r);

const TOOL = 'sekigae';
const REQUIRED = ['data'];

test('書き出し → 読み込み → normalizeData で、クラス・名簿・条件・記録が元どおり', () => {
  const g = newGroup('g1', '3年2組');
  g.names = '青木,男\n井上,女\n上田';
  g.cons.fixed = [{ p: '青木', seat: '0-0' }];
  g.cons.ng = [['井上', '上田']];
  g.history = addHistory([], { at: '9/24 10:00', seed: 42, layout: g.layout, byName: { 青木: '0-0', 井上: '0-1', 上田: '1-0' } });
  g.last = { at: '9/24 10:00', seed: 42, layout: g.layout, assign: { 青木: '0-0', 井上: '0-1', 上田: '1-0' } };
  const data = normalizeData({ current: 'g1', groups: [g] });
  const text = JSON.stringify(buildBackup(TOOL, { data }), null, 2);
  const r = parseBackup(text, TOOL, REQUIRED);
  assert.equal(r.ok, true);
  assert.deepEqual(normalizeData(r.data.data), data);
});

test('normalizeData: 壊れた中身は正規化で落とす（同じ席に 2 人・変な席のキー・長すぎる名前）', () => {
  const d = normalizeData({ current: 'nope', groups: [{ id: 'a b<script>', name: 'x'.repeat(100), history: [{ assign: { A: '0-0', B: '0-0', C: 'zzz' } }], last: 'bad' }, null] });
  assert.equal(d.groups.length, 2);
  assert.equal(d.current, d.groups[0].id);
  assert.match(d.groups[0].id, /^[A-Za-z0-9_-]+$/);
  assert.equal(d.groups[0].name.length, 30);
  assert.deepEqual(d.groups[0].history[0].assign, { A: '0-0' });
  assert.equal(d.groups[0].last, null);
  assert.notEqual(d.groups[0].id, d.groups[1].id);
});

test('画面の文（text.js の TEXT.backup）: 断った理由ごとに伝える', () => {
  const b = (tool, extra) => JSON.stringify(Object.assign(buildBackup(tool, { data: { current: 'g1', groups: [newGroup('g1', '3年2組')] } }), extra));
  assert.match(msg(parseBackup(b('other-tool'), TOOL, REQUIRED)), /ほかのツール（other-tool）/);
  assert.match(msg(parseBackup('{"tool": "' + TOOL, TOOL, REQUIRED)), /読み取れませんでした/);
  assert.match(msg(parseBackup(b(TOOL, { version: 2 }), TOOL, REQUIRED)), /新しいバージョン/);
  for (const r of [parseBackup(b(TOOL, { version: '1' }), TOOL, REQUIRED), parseBackup(b(TOOL, { data: {} }), TOOL, REQUIRED)]) {
    assert.equal(r.ok, false);
    assert.ok(msg(r).length > 0, r.code);
  }
});
