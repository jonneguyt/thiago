// Run with node tools/test_reading.mjs. Exercise the real inline game without saving any progress.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const html = fs.readFileSync('app.html', 'utf8');
assert.ok(fs.readFileSync('index.html', 'utf8').includes(html), 'rebuild with python3 tools/build_pages.py');
const script = html.split('<script>')[1].split('</script>')[0];
new vm.Script(script);
const base = script.slice(0, script.indexOf('  show(home());\n\n  // On the GitHub site'));
const state = { v: 2, caught: [25, 4], lvl: { lees: 3, zoek: 3, tel: 4 },
  log: { old: { game: 'lees', level: 2, top: 3 } }, retry: { lees: [{ lvl: 3 }] } };
const sandbox = {
  window: {}, document: { addEventListener() {}, getElementById() {} },
  location: { hostname: 'localhost' }, fetch: () => new Promise(() => {}),
  localStorage: { getItem: () => JSON.stringify(state) }
};
vm.runInNewContext(base + `
  globalThis.game = { GAMES, BOOKS, STEPS, stepOf, fits, WORDS, bookLevel, lineParts, S,
    nextLevel, freshQuestion, casesFor, splitWord, actionsFor, sceneStep,
    autoPrompt, guided, cue, stopCues, say, setAudioContext(value) { actx = value; } };
})();`, sandbox);
const { GAMES, BOOKS, STEPS, stepOf, fits, WORDS, bookLevel, lineParts, S,
  nextLevel, freshQuestion, casesFor, splitWord, actionsFor, sceneStep } = sandbox.game;

// Existing progress, achievements and retry queues survive the level split.
assert.deepEqual([...S.caught], [25, 4]);
assert.equal(S.lvl.tel, 4);
assert.equal(S.lvl.lees, 9);
assert.equal(S.lvl.zoek, 9);
assert.equal(S.lvl.bouw, 1);
assert.equal(S.log.old.top, 9);
assert.equal(S.retry.lees[0].lvl, 9);
const hist = [];
for (let i = 0; i < 6; i++) assert.equal(nextLevel(hist, 2, 8, 0, true, false), 2);
for (let i = 0; i < 3; i++) assert.equal(nextLevel(hist, 2, 8, 0, false, false), 2);
assert.equal(nextLevel(hist, 2, 8, 0, false, false), 3);
assert.equal(nextLevel(hist, 3, 8, 2, false, false), 3);
assert.equal(nextLevel(hist, 3, 8, 2, false, false), 2);

// Every reading target and written alternative is available at its assigned level.
const voice = JSON.parse(fs.readFileSync('voice.json'));
for (const g of ['f', 'ie']) voice['klank:' + g] = fs.statSync('klank-' + g + '.mp3').size;
const wordByName = new Map(WORDS.map(x => [x.w, x]));
assert.equal(wordByName.size, WORDS.length);
for (const x of WORDS) {
  assert.equal(x.g.join(''), x.w);
  assert.ok(stepOf(x) >= 1 && stepOf(x) <= STEPS.length && fits(x.g, stepOf(x)), x.w);
  if (stepOf(x) <= 8) for (const g of x.g) assert.ok(voice['klank:' + g], g);
}
for (const book of BOOKS) {
  assert.ok(bookLevel(book) >= 1 && bookLevel(book) <= 4);
  assert.ok(book.pages.length >= 3 && book.pages.length <= 5);
  for (const [line] of book.pages) assert.ok(fits(lineParts(line).flat(), bookLevel(book)));
}
for (const [k, g] of Object.entries(GAMES)) {
  assert.ok(S.lvl[k] >= 1 && S.lvl[k] <= g.maxLvl, k);
  assert.equal(g.levelText.length, g.maxLvl);
  for (let l = 1; l <= g.maxLvl; l++) {
    if (g.start) g.start(l);
    for (let i = 0; i < 25; i++) {
      const q = g.make(l);
      assert.ok(q.item && q.spoken.length, k);
      if (q.choices.length) assert.ok(q.choices.includes(q.answer), k);
      if (k === 'lees' || k === 'bouw') {
        for (const w of [q.answer, ...(q.kind === 'word' ? q.choices : [])]) {
          const x = wordByName.get(w);
          assert.ok(stepOf(x) <= l && fits(x.g, l), w);
        }
        if (k === 'lees') assert.equal(new Set(q.choices).size, 3);
      }
      if (k === 'zoek') assert.ok(sceneStep(q.answer) <= l);
      if (k === 'doe') assert.ok(actionsFor(l).some(([line]) => line === q.answer));
      if (k === 'speur') {
        assert.ok(casesFor(l).some(group => q.choices.every(w => group.includes(w))));
        for (const w of q.choices) assert.ok(fits(splitWord(w), l));
      }
    }
  }
}
let j = 0;
const pool = { make: () => ({ item: ['a','b','c'][j++ % 3] }) };
assert.equal(freshQuestion(pool, 1, ['c','b','a']).item, 'c');
console.log('OK: progress, help, retries, sound clips, books and every game level.');

// Verify the sound policy per game, including settings restored from an older save.
const { autoPrompt, guided, cue, say, stopCues, setAudioContext } = sandbox.game;
assert.equal(S.audio.mode, 'zelf');
assert.equal(guided(), false);
const prompts = {};
for (const [k, g] of Object.entries(GAMES)) {
  if (g.start) g.start(1);
  prompts[k] = g.make(1);
  const words = autoPrompt(k, prompts[k]);
  if (['bouw', 'speur'].includes(k)) assert.deepEqual([...words], [prompts[k].answer]);
  else if (k === 'klank') assert.deepEqual([...words], [prompts[k].spoken[1]]);
  else if (k === 'sorteer') {
    assert.equal(words[0], prompts[k].spoken[0]);
    assert.equal(words.length, prompts[k].choices.length + 2);
    assert.ok(!words.join(' ').includes('?'));
  } else assert.equal(words.length, 0, k);
}
S.audio.mode = 'samen';
assert.ok(guided());
assert.equal(autoPrompt('lees', prompts.lees), prompts.lees.spoken);
assert.equal(autoPrompt('tel', prompts.tel).length, 0);
S.audio.math = true;
assert.equal(autoPrompt('tel', prompts.tel), prompts.tel.spoken);

// Count actual source starts rather than just checking that a preference was saved.
let starts = 0, stops = 0, speech = 0;
const param = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
function source() {
  return { connect() {}, frequency: param, start() { starts++; }, stop(t) { if (t === undefined) stops++; } };
}
setAudioContext({
  currentTime: 0, sampleRate: 22050,
  createGain: () => ({ connect() {}, gain: param }),
  createOscillator: source, createBufferSource: source,
  createBiquadFilter: () => ({ frequency: {}, connect() {} }),
  createBuffer: (_, n) => ({ getChannelData: () => new Float32Array(n) })
});
sandbox.window.speechSynthesis = sandbox.speechSynthesis = {
  getVoices: () => [], cancel() {}, speak(u) { speech++; u.onend(); }
};
sandbox.SpeechSynthesisUtterance = class {};
sandbox.setTimeout = () => {};
await say('vis');
assert.equal(speech, 1);
S.audio.speech = false;
await say('vis');
assert.equal(speech, 1);
assert.ok(!guided());
for (const [key, task] of Object.entries(prompts)) assert.equal(autoPrompt(key, task).length, 0);
const effects = ['tile', 'page', 'right', 'nat', 'val', 'tik', 'pik', 'los', 'eet'];
for (const effect of effects) {
  const before = starts;
  cue(effect);
  assert.ok(starts > before, effect);
}
stopCues();
assert.equal(stops, starts);
S.audio.effects = false;
const baseline = starts;
effects.forEach(cue);
assert.equal(starts, baseline);
cue('catch');
assert.ok(starts > baseline);
S.audio.music = false;
const total = starts;
cue('catch');
assert.equal(starts, total);
S.audio.music = S.audio.effects = S.audio.speech = true;
S.mute = true;
assert.equal(guided(), false);
for (const [key, task] of Object.entries(prompts)) assert.equal(autoPrompt(key, task).length, 0);
await say('vis');
assert.equal(speech, 1);
[...effects, 'catch'].forEach(cue);
assert.equal(starts, total);
console.log('OK: independent reading, guided practice, maths, mute and separate sound channels.');
