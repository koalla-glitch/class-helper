const test = require('node:test');
const assert = require('node:assert');
const L = require('../logic.js');

test('loadState: broken or empty storage gives defaults', () => {
  assert.deepStrictEqual(L.loadState(null), L.defaultState());
  assert.deepStrictEqual(L.loadState('{not json'), L.defaultState());
  assert.strictEqual(L.defaultState().goal, 10);
});

test('loadState: keeps saved roster and fills missing fields', () => {
  const s = L.loadState(JSON.stringify({ roster: ['Amy'] }));
  assert.deepStrictEqual(s.roster, ['Amy']);
  assert.strictEqual(s.goal, 10);
  assert.ok(Array.isArray(s.words) && s.words.length > 0);
});

test('pickNext: empty roster returns null', () => {
  assert.deepStrictEqual(L.pickNext([], []), { name: null, picked: [] });
});

test('pickNext: single child always picked', () => {
  let r = L.pickNext(['Amy'], []);
  assert.strictEqual(r.name, 'Amy');
  r = L.pickNext(['Amy'], r.picked);
  assert.strictEqual(r.name, 'Amy');
});

test('pickNext: no repeats until everyone picked', () => {
  const roster = ['A', 'B', 'C'];
  let picked = [];
  const seen = new Set();
  for (let i = 0; i < 3; i++) {
    const r = L.pickNext(roster, picked);
    seen.add(r.name);
    picked = r.picked;
  }
  assert.strictEqual(seen.size, 3);
  const r = L.pickNext(roster, picked);
  assert.ok(roster.includes(r.name));
  assert.deepStrictEqual(r.picked, [r.name]);
});

test('pickNext: ignores picked names no longer in roster', () => {
  const r = L.pickNext(['A'], ['Z']);
  assert.strictEqual(r.name, 'A');
});

test('addSticker: counts and reports goal', () => {
  let r = L.addSticker({}, 'Amy', 2);
  assert.deepStrictEqual(r, { stickers: { Amy: 1 }, reachedGoal: false });
  r = L.addSticker(r.stickers, 'Amy', 2);
  assert.deepStrictEqual(r, { stickers: { Amy: 2 }, reachedGoal: true });
});

test('pruneStickers: removes children not in roster', () => {
  assert.deepStrictEqual(L.pruneStickers({ A: 1, B: 3 }, ['B']), { B: 3 });
});

test('circleSentence', () => {
  const d = new Date(2026, 11, 21);
  assert.strictEqual(
    L.circleSentence(d, 'sunny', 'happy'),
    'Today is Monday, December 21. It is sunny. I feel happy.'
  );
});

test('makeNote: uses name and activities', () => {
  const n = L.makeNote({ name: 'Amy', activities: ['phonics'], moods: ['active'] });
  assert.match(n.en, /Amy/);
  assert.match(n.ko, /Amy/);
  assert.match(n.en, /phonics/i);
});

test('makeNote: no name falls back', () => {
  const n = L.makeNote({ name: '', activities: [], moods: [] });
  assert.match(n.en, /Your child/);
  assert.match(n.ko, /아이/);
});

test('formatTime', () => {
  assert.strictEqual(L.formatTime(0), '0:00');
  assert.strictEqual(L.formatTime(65), '1:05');
  assert.strictEqual(L.formatTime(600), '10:00');
});
