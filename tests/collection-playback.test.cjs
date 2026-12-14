const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../static/discover.js'), 'utf8');
const flush = () => new Promise(setImmediate);

function harness(play) {
  const streams = [];
  const elements = new Map();
  const timers = new Map();
  const handlers = new Map();
  let now = 0, nextTimer = 0, resets = 0;
  function element(selector) {
    if (!elements.has(selector)) elements.set(selector, { dataset: {}, querySelector: child => element(`${selector} ${child}`) });
    return elements.get(selector);
  }
  class EventSource {
    constructor(url) { this.url = url; this.handlers = new Map(); streams.push(this); }
    addEventListener(type, callback) { this.handlers.set(type, callback); }
    close() { this.closed = true; }
    send(type, data) { if (!this.closed) this.handlers.get(type)?.({ data: JSON.stringify(data) }); }
  }
  const audio = { currentTime: 0, duration: 189, pause() {}, addEventListener(type, callback) { handlers.set(type, callback); } };
  const context = vm.createContext({
    AbortController, URLSearchParams, EventSource, audio, tracks: new Map(),
    $: element, fetch: () => new Promise(() => {}),
    performance: { now: () => now },
    setTimeout(callback, delay) { timers.set(++nextTimer, { callback, when: now + delay }); return nextTimer; },
    clearTimeout(id) { timers.delete(id); },
    ensureAudioGraph() {}, audioCtx: { state: 'running' }, toast() {},
    clearUnplayableTrack() { resets++; },
    currentToken: null,
    play(token) { context.currentToken = token; audio.currentTime = 0; return play(token); },
  });
  const evaluate = text => vm.runInContext(text, context);
  evaluate(source);

  async function advance(ms) {
    const end = now + ms;
    for (;;) {
      const next = [...timers].filter(([, timer]) => timer.when <= end).sort((a, b) => a[1].when - b[1].when)[0];
      if (!next) break;
      const [id, timer] = next;
      now = timer.when;
      timers.delete(id);
      timer.callback();
      await flush();
    }
    now = end;
    await flush();
  }
  return { evaluate, advance, streams, element, audio, handlers, resets: () => resets };
}

test('exact matches take priority and abort closes the pending stream', async () => {
  const h = harness(() => Promise.resolve());
  h.evaluate(`const cancel = new AbortController();
    const candidates = openCollectionCandidates({title:'慌啥子嘛',artist:'赵本山'}, cancel.signal, () => {});`);
  const first = h.evaluate('candidates.next()');
  h.streams[0].send('result', { token: 'album-match', match_rank: 1 });
  await h.advance(1000);
  h.streams[0].send('result', { token: 'exact', match_rank: 2 });
  assert.equal((await first).token, 'exact');
  const backup = h.evaluate('candidates.next()');
  await h.advance(1000);
  assert.equal((await backup).token, 'album-match');
  const pending = h.evaluate('candidates.next()');
  h.evaluate('cancel.abort()');
  assert.equal(await pending, null);
  assert.equal(h.streams[0].closed, true);
});

test('keeps slow sources after a failed candidate and resumes after a mid-song error', async () => {
  const played = [];
  const h = harness(token => {
    played.push(token);
    return token === 'fast' ? Promise.reject(new Error('CDN failed')) : Promise.resolve();
  });
  h.evaluate(`shownCollection = {title:'新歌榜', tracks:[{title:'慌啥子嘛(赵本山版)',artist:'赵本山'}]};
    startCollection(shownCollection, 0);`);
  h.streams[0].send('result', { token: 'fast', match_rank: 2 });
  await h.advance(18000);
  assert.deepEqual(played, ['fast']);
  h.streams[0].send('result', { token: 'slow', match_rank: 1 });
  await h.advance(2000);
  assert.deepEqual(played, ['fast', 'slow']);
  assert.equal(h.element('#npCollection').textContent, '来自新歌榜');
  assert.equal(h.streams.length, 1);

  h.audio.currentTime = 39;
  h.audio.error = new Error('stream interrupted');
  h.handlers.get('error')();
  h.streams[0].send('result', { token: 'replacement', match_rank: 2 });
  await flush();
  assert.deepEqual(played, ['fast', 'slow', 'replacement']);
  assert.equal(h.audio.currentTime, 39);
  assert.equal(h.streams.length, 1);
  h.streams[0].send('done', {});
});

test('switching songs cancels old work and an exhausted list clears the footer', async () => {
  const played = [];
  const h = harness(token => {
    played.push(token);
    return new Promise(() => {});
  });
  h.evaluate(`shownCollection = {title:'新歌榜', tracks:[{title:'旧曲',artist:'甲'},{title:'新曲',artist:'乙'}]};
    startCollection(shownCollection, 0);`);
  h.streams[0].send('result', { token: 'old', match_rank: 2 });
  await flush();
  h.evaluate('stepCollection(1)');
  assert.equal(h.streams[0].closed, true);
  h.streams[0].send('result', { token: 'late', match_rank: 2 });
  h.streams[1].send('done', {});
  await flush();
  assert.deepEqual(played, ['old']);
  assert.equal(h.element('#collectionTracks li[data-index="1"]').dataset.state, 'unavailable');
  assert.equal(h.element('#npCollection').hidden, true);
  assert.equal(h.resets(), 1);
});
