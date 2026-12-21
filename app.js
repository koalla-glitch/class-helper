(function () {
  const KEY = 'kteach.v1';
  let state = Logic.loadState(localStorage.getItem(KEY));
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));
  const $ = id => document.getElementById(id);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), 1800);
  }

  function speak(text) {
    if (!('speechSynthesis' in window)) { toast('이 기기는 소리 읽기를 지원하지 않아요'); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = 0.85;
    const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith('en'));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }

  // ---------- Navigation ----------
  const onShow = {};
  function go(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
    window.scrollTo(0, 0);
    if (onShow[id]) onShow[id]();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-go]');
    if (b) go(b.dataset.go);
  });

  // ---------- Circle Time ----------
  const WEATHER = [['☀️', 'sunny'], ['☁️', 'cloudy'], ['🌧️', 'rainy'], ['❄️', 'snowy'], ['💨', 'windy']];
  const FEEL = [['😄', 'happy'], ['😢', 'sad'], ['😴', 'sleepy'], ['😠', 'angry'], ['🤩', 'excited'], ['😌', 'calm']];
  const circle = { weather: null, feeling: null };
  function buildPicks(rowId, list, key) {
    const row = $(rowId); row.innerHTML = '';
    list.forEach(([e, w]) => {
      const b = el('button', 'pick', `<span class="e">${e}</span>${w}`);
      b.onclick = () => {
        circle[key] = w;
        row.querySelectorAll('.pick').forEach(p => p.classList.toggle('sel', p === b));
        updateSentence(); speak(w);
      };
      row.appendChild(b);
    });
  }
  function updateSentence() {
    if (!circle.weather || !circle.feeling) return;
    $('cSentence').textContent = Logic.circleSentence(new Date(), circle.weather, circle.feeling);
  }
  onShow.circle = () => {
    const d = new Date();
    $('cDay').textContent = d.toLocaleDateString('en-US', { weekday: 'long' });
    $('cDate').textContent = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    updateSentence();
  };
  buildPicks('weatherRow', WEATHER, 'weather');
  buildPicks('feelRow', FEEL, 'feeling');
  $('cSpeak').onclick = () => {
    const s = $('cSentence').textContent;
    if (!circle.weather || !circle.feeling) { speak(`Today is ${$('cDay').textContent}.`); return; }
    speak(s);
  };

  // ---------- Picker ----------
  function renderPicker() {
    const r = state.roster;
    const done = state.picked.filter(n => r.includes(n));
    $('pInfo').textContent = r.length ? `${r.length}명 중 ${done.length}명 발표 완료` : '설정에서 우리 반 명단을 먼저 넣어 주세요 ⚙️';
    $('pDone').innerHTML = done.map(n => `<span>✔ ${esc(n)}</span>`).join('');
    $('pGo').disabled = !r.length;
  }
  onShow.picker = () => { $('pName').textContent = '?'; renderPicker(); };
  $('pGo').onclick = () => {
    const btn = $('pGo'); btn.disabled = true;
    const name = $('pName');
    let i = 0;
    const spin = setInterval(() => {
      name.textContent = state.roster[i++ % state.roster.length];
    }, 70);
    setTimeout(() => {
      clearInterval(spin);
      const res = Logic.pickNext(state.roster, state.picked);
      state.picked = res.picked; save();
      name.textContent = res.name;
      name.classList.remove('pop'); void name.offsetWidth; name.classList.add('pop');
      speak(res.name);
      renderPicker();
    }, 1200);
  };
  $('pReset').onclick = () => { state.picked = []; save(); $('pName').textContent = '?'; renderPicker(); };

  // ---------- Timer ----------
  const C = 276.46;
  const timer = { total: 60, left: 60, id: null };
  function drawTimer() {
    $('tText').textContent = Logic.formatTime(timer.left);
    $('tArc').style.strokeDashoffset = C * (1 - timer.left / timer.total);
    $('tArc').style.stroke = timer.left <= 10 ? 'var(--berry)' : 'var(--sky)';
    $('tStart').textContent = timer.id ? '⏸ Pause' : '▶ Start';
  }
  function stopTimer() { clearInterval(timer.id); timer.id = null; }
  function beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.35, 0.7].forEach(t => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(0.3, ctx.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.3);
        o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.3);
      });
    } catch (e) { /* no audio */ }
  }
  [1, 3, 5, 10].forEach(m => {
    const b = el('button', 'chip', `${m}분`);
    b.onclick = () => { stopTimer(); timer.total = timer.left = m * 60; drawTimer(); };
    $('tPresets').appendChild(b);
  });
  $('tStart').onclick = () => {
    if (timer.id) { stopTimer(); drawTimer(); return; }
    if (timer.left <= 0) timer.left = timer.total;
    const end = Date.now() + timer.left * 1000;
    timer.id = setInterval(() => {
      timer.left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      if (timer.left === 0) { stopTimer(); beep(); speak("Time's up!"); }
      drawTimer();
    }, 250);
    drawTimer();
  };
  $('tReset').onclick = () => { stopTimer(); timer.left = timer.total; drawTimer(); };
  drawTimer();

  // ---------- Phonics ----------
  const fc = { order: [], i: 0, hidden: false };
  function resetOrder() { fc.order = state.words.map((_, i) => i); fc.i = 0; }
  function drawCard() {
    if (!state.words.length) return;
    const w = state.words[fc.order[fc.i]] || state.words[0];
    $('fLetter').textContent = w[0].toUpperCase() + w[0].toLowerCase();
    $('fWord').textContent = fc.hidden ? '❓' : w;
  }
  onShow.phonics = () => { if (fc.order.length !== state.words.length) resetOrder(); drawCard(); };
  const curWord = () => state.words[fc.order[fc.i]];
  $('fNext').onclick = () => { fc.i = (fc.i + 1) % fc.order.length; drawCard(); };
  $('fPrev').onclick = () => { fc.i = (fc.i - 1 + fc.order.length) % fc.order.length; drawCard(); };
  $('fSay').onclick = () => { const w = curWord(); speak(`${w[0].toUpperCase()}. ${w}.`); };
  $('fCard').onclick = () => { fc.hidden = !fc.hidden; drawCard(); };
  $('fShuffle').onclick = () => {
    for (let i = fc.order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [fc.order[i], fc.order[j]] = [fc.order[j], fc.order[i]]; }
    fc.i = 0; drawCard(); toast('카드를 섞었어요');
  };

  // ---------- Stickers ----------
  function renderStickers() {
    const box = $('sKids'); box.innerHTML = '';
    if (!state.roster.length) { box.appendChild(el('p', 'muted', '설정에서 우리 반 명단을 먼저 넣어 주세요 ⚙️')); return; }
    state.roster.forEach(name => {
      const n = state.stickers[name] || 0;
      const k = el('div', 'kid');
      k.innerHTML = `<div class="row"><b>${esc(name)}</b><button class="plus" aria-label="스티커 추가">+</button></div>
        <div class="stars">${'⭐'.repeat(n)}<span style="opacity:.25">${'☆'.repeat(Math.max(0, state.goal - n))}</span></div>
        <div class="row"><span class="hint">${n} / ${state.goal}</span><button class="minus">하나 빼기</button></div>`;
      k.querySelector('.plus').onclick = () => {
        const r = Logic.addSticker(state.stickers, name, state.goal);
        state.stickers = r.stickers; save(); renderStickers();
        if (r.reachedGoal && r.stickers[name] === state.goal) {
          $('celebrateMsg').textContent = `Great job, ${name}!`;
          $('celebrate').classList.add('on'); speak(`Great job, ${name}!`);
        }
      };
      k.querySelector('.minus').onclick = () => {
        state.stickers = Object.assign({}, state.stickers, { [name]: Math.max(0, n - 1) }); save(); renderStickers();
      };
      box.appendChild(k);
    });
  }
  onShow.stickers = renderStickers;
  $('celebrate').onclick = () => $('celebrate').classList.remove('on');

  // ---------- Note ----------
  const ACT_KO = { phonics: '파닉스', story: '동화', song: '노래', art: '미술', play: '게임', words: '단어', outdoor: '바깥 놀이', cooking: '요리' };
  const MOOD_KO = { active: '적극적', kind: '친절함', brave: '영어로 말하기', focused: '집중', cheerful: '밝음', tired: '피곤해 보임', ate_well: '밥 잘 먹음' };
  const note = { acts: new Set(), moods: new Set() };
  function buildChips(boxId, labels, set) {
    const box = $(boxId); box.innerHTML = '';
    Object.keys(labels).forEach(k => {
      const b = el('button', 'chip', labels[k]);
      b.onclick = () => { set.has(k) ? set.delete(k) : set.add(k); b.classList.toggle('sel', set.has(k)); renderNote(); };
      box.appendChild(b);
    });
  }
  function renderNote() {
    const n = Logic.makeNote({ name: $('nName').value, activities: [...note.acts], moods: [...note.moods] });
    $('nKo').textContent = n.ko; $('nEn').textContent = n.en;
  }
  buildChips('nActs', ACT_KO, note.acts);
  buildChips('nMoods', MOOD_KO, note.moods);
  $('nName').oninput = renderNote;
  onShow.note = () => {
    $('nRoster').innerHTML = state.roster.map(n => `<option value="${esc(n)}">`).join('');
    renderNote();
  };
  $('nCopy').onclick = async () => {
    const text = `${$('nKo').textContent}\n\n${$('nEn').textContent}`;
    try { await navigator.clipboard.writeText(text); toast('복사했어요! 붙여 넣기 하세요'); }
    catch (e) {
      const ta = el('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); ta.remove(); toast('복사했어요!');
    }
  };
  $('nClear').onclick = () => {
    note.acts.clear(); note.moods.clear(); $('nName').value = '';
    document.querySelectorAll('#note .chip.sel').forEach(c => c.classList.remove('sel'));
    renderNote();
  };

  // ---------- Settings ----------
  onShow.settings = () => {
    $('setRoster').value = state.roster.join('\n');
    $('setGoal').value = state.goal;
    $('setWords').value = state.words.join('\n');
  };
  const lines = s => [...new Set(s.split('\n').map(x => x.trim()).filter(Boolean))];
  $('setSave').onclick = () => {
    state.roster = lines($('setRoster').value);
    const g = parseInt($('setGoal').value, 10);
    state.goal = g > 0 && g <= 50 ? g : 10;
    const w = lines($('setWords').value);
    state.words = w.length ? w : Logic.defaultState().words;
    state.stickers = Logic.pruneStickers(state.stickers, state.roster);
    state.picked = state.picked.filter(n => state.roster.includes(n));
    resetOrder(); save(); onShow.settings();
    toast('저장했어요');
  };
  $('setResetStickers').onclick = () => {
    if (confirm('모든 아이의 스티커를 0개로 되돌릴까요?')) { state.stickers = {}; save(); toast('스티커를 초기화했어요'); }
  };

  // ---------- PWA ----------
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
