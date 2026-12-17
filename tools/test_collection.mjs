// Run with node tools/test_collection.mjs. Every tab uses the same simulated device.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const store = new Map();
const page = path => readFileSync(new URL('../' + path + 'index.html', import.meta.url), 'utf8');
const editions = ['', 'thiago_2/'];

// Exercise each shipped game with fake storage, without starting the browser or its audio.
function tab(path) {
  const events = {};
  const element = { append() {}, querySelector() { return element; }, querySelectorAll: () => [],
    children: [{}, {}], content: { get firstElementChild() { return element; } } };
  const sandbox = {
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    document: { addEventListener() {}, getElementById: () => ({querySelector: () => null}), createElement: () => element },
    window: { addEventListener: (name, fn) => events[name] = fn },
    location: { hostname: 'localhost', protocol: 'http:', reload() { events.reload = true; } },
    fetch: () => new Promise(() => {}), setTimeout() {}, clearTimeout() {}
  };
  const script = page(path).split('<script>')[1].split('</script>')[0];
  new vm.Script(script);
  vm.runInNewContext(script.replace('  show(home());\n\n  // On the GitHub site',
    '  globalThis.game = { S, KEY, save, catchScreen, POKE, reset() { S = fresh(); save(true); } };\n  // On the GitHub site'), sandbox);
  return { ...sandbox.game, events };
}

for (const path of editions) {
  const a = tab(path), b = tab(path);
  const saved = () => JSON.parse(store.get(a.KEY));
  const ids = a.POKE.map(([id]) => id);
  assert.equal(new Set(ids).size, 80);
  assert.deepEqual([...a.S.caught], [25]);
  a.catchScreen('lees');
  const first = saved().caught;
  assert.equal(first.length, 2);
  b.save(); // a suspended tab writes before receiving its storage event
  assert.deepEqual(saved().caught, first);
  b.catchScreen('tel');
  assert.equal(saved().caught.length, 3);
  assert.equal(saved().bonusQ, 1);
  a.events.pageshow();
  assert.deepEqual([...a.S.caught], saved().caught);
  a.catchScreen('bonus');
  b.catchScreen('bonus'); // the same button was visible in both tabs
  assert.equal(saved().bonusQ, 0);
  assert.equal(saved().caught.length, 4);
  b.events.storage({key: a.KEY});
  assert.deepEqual([...b.S.caught], saved().caught);

  // Simulate an overlapping write that replaced one catch. Keep both and preserve newer settings.
  const overlap = saved();
  const otherId = ids.find(id => !overlap.caught.includes(id));
  const missing = overlap.caught.pop();
  overlap.caught.push(otherId);
  overlap.mute = true;
  store.set(a.KEY, JSON.stringify(overlap));
  a.events.storage({key: a.KEY});
  assert.deepEqual(saved().caught, [...overlap.caught, missing]);
  assert.equal(saved().mute, true);
  assert.equal(tab(path).S.caught.length, 5);

  // Each catch adds exactly one distinct entry until full. A full collection stays intact.
  for (let n = 5; n <= ids.length; n++) {
    const before = saved().caught;
    (n % 2 ? a : b).catchScreen('tel');
    const after = saved().caught;
    assert.ok(before.every(id => after.includes(id)));
    assert.equal(new Set(after).size, Math.min(n + 1, ids.length));
  }
  assert.deepEqual(new Set(tab(path).S.caught), new Set(ids));
  a.reset();
  b.save();
  assert.ok(b.events.reload);
  assert.deepEqual(saved().caught, [25]);
  console.log('Passed collection, bonus, reload and reset tests for', a.KEY);
}

// A catch in one edition never unlocks anything in the other.
const original = tab(''), second = tab('thiago_2/');
assert.notEqual(original.KEY, second.KEY);
original.catchScreen('tel');
second.events.storage({key: original.KEY});
second.save();
assert.equal(tab('').S.caught.length, 2);
assert.equal(tab('thiago_2/').S.caught.length, 1);
console.log('Passed edition isolation test.');
