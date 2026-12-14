'use strict';

let shownCollection = null;
let collectionPlayback = null;
const sections = { featured: '#featuredMixes', chart: '#chartMixes', scene: '#sceneMixes' };
const localTrackLimit = { featured: 50, scene: 40 };

function showView(view) {
  $('#discover').hidden = view !== 'discover';
  $('#collection').hidden = view !== 'collection';
  $('#results').hidden = view !== 'search';
  $('#discoverHome').setAttribute('aria-pressed', String(view === 'discover'));
  $('.results-wrap').scrollTop = 0;
  if (view !== 'search') {
    searchES?.close();
    searchES = null;
    $('#searchBtn').disabled = false;
    $('#resultsHead').hidden = true;
    $('#placeholder').hidden = true;
    setStatus(false, '');
  }
}

$('#discoverHome').onclick = () => showView('discover');
$('#collectionBack').onclick = () => {
  showView('discover');
  $(`#mix-${shownCollection?.id} .mix-open`)?.focus();
};
$('#collectionPlay').onclick = () => startCollection(shownCollection, 0);
$('#npCollection').onclick = () => {
  if (collectionPlayback) showCollection(collectionPlayback.list, { focusCurrent: true });
};

async function loadDiscover() {
  try {
    const response = await fetch('/static/discover.json');
    if (!response.ok) throw new Error('无法加载歌单');
    const cards = await response.json();
    for (const card of cards) {
      if (card.tracks) card.tracks = card.tracks.slice(0, localTrackLimit[card.section]);
      $(sections[card.section]).append(buildCard(card));
    }
    let charts = {};
    try {
      const response = await fetch('/api/discover/charts');
      if (response.ok) charts = await response.json();
    } catch { /* The local collections are already visible. */ }
    for (const card of cards.filter(card => card.chart)) {
      Object.assign(card, charts[card.chart] || { tracks: [], source: '酷我音乐' });
      $(`#mix-${card.id}`).replaceWith(buildCard(card));
    }
  } catch {
    $('#featuredMixes').textContent = '精选歌单加载失败，刷新后重试。';
  }
}

function buildCard(card) {
  const chart = Boolean(card.chart);
  const tracks = card.tracks || [];
  const state = card.tracks ? '暂未取得榜单' : '正在获取榜单…';
  const node = document.createElement('article');
  node.id = `mix-${card.id}`;
  node.className = chart ? 'chart-card' : 'mix-card';
  const stamp = card.updated ? ` · ${esc(card.updated)} 更新` : '';
  const preview = chart && tracks.length ? `<ol class="chart-preview">${tracks.slice(0, 3).map(t =>
    `<li><span>${esc(t.title)}</span><small>${esc(t.artist)}</small></li>`).join('')}</ol>` : '';
  const cover = chart ? '' : `<img class="mix-art" src="/static/covers/${encodeURIComponent(card.id)}.webp" alt="" loading="lazy">`;
  const metadata = chart ? `<span class="mix-meta">${tracks.length ? `${esc(card.source)}${stamp}` : state}</span>` : '';
  node.innerHTML = `
    <button type="button" class="mix-open" ${tracks.length ? '' : 'disabled'}>
      ${cover}
      <span class="mix-title">${esc(card.title)}</span>
      ${metadata}
    </button>
    <button type="button" class="mix-play" aria-label="播放${esc(card.title)}" ${tracks.length ? '' : 'disabled'}>${ICON_PLAY}</button>
    ${preview}`;
  node.querySelector('.mix-open').onclick = () => showCollection(card);
  node.querySelector('.mix-play').onclick = () => { showCollection(card); startCollection(card, 0); };
  return node;
}

function showCollection(card, { focusCurrent = false } = {}) {
  shownCollection = card;
  $('#collectionTitle').textContent = card.title;
  const meta = $('#collectionMeta');
  meta.textContent = `${card.tracks.length} 首`;
  const description = $('#collectionDescription');
  description.textContent = card.description || '';
  description.hidden = !description.textContent;
  if (card.url) {
    const link = document.createElement('a');
    link.href = card.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = card.source;
    meta.append(' · ', link);
    if (card.updated) meta.append(` · ${card.updated} 更新`);
  }
  $('#collectionTracks').innerHTML = card.tracks.map((track, index) => `
    <li data-index="${index}">
      <span class="collection-index">${String(index + 1).padStart(2, '0')}</span>
      <div class="collection-song"><strong>${esc(track.title)}</strong><span>${esc(track.artist)}${track.album ? ' · ' + esc(track.album) : ''}</span></div>
      <span class="track-state"></span>
      <button type="button" aria-label="播放 ${esc(track.title)}">${ICON_PLAY}</button>
    </li>`).join('');
  $('#collectionTracks').querySelectorAll('li').forEach((li, index) => {
    li.querySelector('button').onclick = () => startCollection(card, index);
  });
  $('#collectionStatus').textContent = '';
  if (collectionPlayback?.list === card) {
    if (collectionPlayback.token) markCollectionTrack(collectionPlayback, collectionPlayback.index, 'playing', audio.paused ? '已暂停' : '正在播放');
    else if (collectionPlayback.controller) markCollectionTrack(collectionPlayback, collectionPlayback.index, 'loading', '查找音源…');
  }
  showView('collection');
  const currentRow = focusCurrent && collectionPlayback?.list === card
    ? $(`#collectionTracks li[data-index="${collectionPlayback.index}"]`)
    : null;
  if (currentRow) {
    currentRow.scrollIntoView({ block: 'center' });
    currentRow.querySelector('button').focus({ preventScroll: true });
  } else {
    $('#collectionTitle').focus({ preventScroll: true });
  }
}

function openCollectionCandidates(track, signal, onSlow) {
  const params = new URLSearchParams({ title: track.title, artist: track.artist, album: track.album || '' });
  const events = new EventSource(`/api/discover/resolve?${params}`);
  const exact = [], fallback = [];
  let finished = false, fallbackReady = false, wake, grace;
  const limit = setTimeout(close, 45000);
  const slow = setTimeout(onSlow, 8000);

  function notify() {
    const pending = wake;
    wake = null;
    pending?.();
  }

  function close() {
    if (finished) return;
    finished = true;
    clearTimeout(limit);
    clearTimeout(slow);
    clearTimeout(grace);
    signal.removeEventListener('abort', close);
    events.close();
    notify();
  }

  signal.addEventListener('abort', close, { once: true });
  events.addEventListener('result', event => {
    if (finished) return;
    const candidate = JSON.parse(event.data);
    if (candidate.match_rank === 2) exact.push(candidate);
    else if (candidate.match_rank === 1) {
      fallback.push(candidate);
      if (!grace) {
        grace = setTimeout(() => { fallbackReady = true; notify(); }, 2000);
      }
    }
    notify();
  });
  events.addEventListener('done', close);
  events.onerror = close;

  return {
    close,
    async next() {
      while (!signal.aborted) {
        if (exact.length) return exact.shift();
        if ((fallbackReady || finished) && fallback.length) return fallback.shift();
        if (finished) break;
        await new Promise(resolve => { wake = resolve; });
      }
      return null;
    },
  };
}

function markCollectionTrack(session, index, state, label) {
  if (shownCollection !== session.list) return;
  const row = $(`#collectionTracks li[data-index="${index}"]`);
  if (!row) return;
  row.dataset.state = state;
  row.querySelector('.track-state').textContent = label;
}

function collectionStatus(session, message) {
  if (shownCollection === session.list) $('#collectionStatus').textContent = message;
}

function setNowPlayingCollection(card) {
  const button = $('#npCollection');
  button.hidden = !card;
  button.textContent = card ? `来自${card.title}` : '';
  button.title = card ? `返回${card.title}并定位当前曲目` : '';
}

function stopCollection() {
  if (!collectionPlayback) return;
  const session = collectionPlayback;
  session.controller?.abort();
  markCollectionTrack(session, session.index, '', '');
  collectionStatus(session, '');
  collectionPlayback = null;
  setNowPlayingCollection(null);
}

function startCollection(list, index) {
  if (!list?.tracks.length) return;
  stopCollection();
  ensureAudioGraph();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  collectionPlayback = { list, index, controller: null, token: null, candidates: null };
  $('#player').dataset.empty = 'false';
  playCollectionAt(index, 1);
}

function stepCollection(dir) {
  if (!collectionPlayback) return false;
  const { index, list } = collectionPlayback;
  const next = index + dir;
  if (next >= 0 && next < list.tracks.length) playCollectionAt(next, dir);
  else if (dir > 0) collectionStatus(collectionPlayback, '歌单已播放完毕。');
  return true;
}

function startPausedCollection() {
  return Boolean(collectionPlayback?.controller && !collectionPlayback.token);
}

async function playCollectionAt(index, direction, failedAt = null) {
  const state = collectionPlayback;
  if (failedAt === null) {
    state.controller?.abort();
    state.controller = new AbortController();
  }
  if (state.index !== index) {
    const previous = $(`#collectionTracks li[data-index="${state.index}"]`);
    if (previous?.dataset.state !== 'unavailable') markCollectionTrack(state, state.index, '', '');
  }
  state.token = null;
  const { signal } = state.controller;
  audio.pause();

  for (; index >= 0 && index < state.list.tracks.length; index += direction) {
    state.index = index;
    const track = state.list.tracks[index];
    const mediaDeadline = performance.now() + 60000;
    markCollectionTrack(state, index, 'loading', '查找音源…');
    collectionStatus(state, `查找《${track.title}》…`);
    const resumeAt = failedAt || 0;
    const candidates = failedAt !== null ? state.candidates : openCollectionCandidates(track, signal, () => {
      if (!state.token) collectionStatus(state, `仍在为《${track.title}》查找其他音源…`);
    });
    state.candidates = candidates;
    failedAt = null;
    while (!signal.aborted && performance.now() < mediaDeadline) {
      const result = await candidates.next();
      if (signal.aborted) return;
      if (!result || performance.now() >= mediaDeadline) break;
      tracks.set(result.token, result);
      let timeout, onAbort;
      try {
        const remaining = Math.min(14000, mediaDeadline - performance.now());
        await Promise.race([
          play(result.token, true),
          new Promise((_, reject) => {
            onAbort = () => reject(new Error('已切换曲目'));
            signal.addEventListener('abort', onAbort, { once: true });
            timeout = setTimeout(() => reject(new Error('播放超时')), remaining);
          }),
        ]);
        if (signal.aborted) return;
        if (resumeAt > 0 && resumeAt < audio.duration) audio.currentTime = resumeAt;
        state.token = result.token;
        setNowPlayingCollection(state.list);
        markCollectionTrack(state, index, 'playing', '正在播放');
        collectionStatus(state, '');
        return;
      } catch (error) {
        if (signal.aborted) return;
        if (error.name === 'NotAllowedError') {
          state.token = result.token;
          setNowPlayingCollection(state.list);
          markCollectionTrack(state, index, '', '待播放');
          collectionStatus(state, '请点击底部播放按钮。');
          toast('请点击底部播放按钮');
          return;
        }
        audio.pause();
        collectionStatus(state, `正在为《${track.title}》换源…`);
      } finally {
        clearTimeout(timeout);
        if (onAbort) signal.removeEventListener('abort', onAbort);
      }
    }
    if (signal.aborted) return;
    candidates.close();
    markCollectionTrack(state, index, 'unavailable', '暂不可播');
  }
  state.controller = null;
  state.candidates = null;
  setNowPlayingCollection(null);
  clearUnplayableTrack();
  collectionStatus(state, '没有找到更多可播放的曲目。');
  toast('没有找到更多可播放的曲目');
}

audio.addEventListener('error', () => {
  const state = collectionPlayback;
  if (!state?.token || state.token !== currentToken || !audio.error) return;
  playCollectionAt(state.index, 1, audio.currentTime);
});

loadDiscover();
