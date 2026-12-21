(function (root) {
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];

  const DEFAULT_WORDS = ['apple', 'ball', 'cat', 'dog', 'egg', 'fish', 'goat', 'hat',
    'igloo', 'jam', 'kite', 'lion', 'moon', 'nest', 'orange', 'pig', 'queen', 'rabbit',
    'sun', 'tiger', 'umbrella', 'van', 'water', 'fox', 'yo-yo', 'zebra'];

  // 알림장용 활동/모습 사전 (영어, 한국어)
  const ACTIVITIES = {
    phonics: ['practiced phonics sounds', '파닉스 소리를 연습했어요'],
    story: ['listened to an English story', '영어 동화를 들었어요'],
    song: ['sang English songs', '영어 노래를 불렀어요'],
    art: ['made a fun art project', '즐거운 미술 활동을 했어요'],
    play: ['played games with friends', '친구들과 게임을 했어요'],
    words: ['learned new English words', '새로운 영어 단어를 배웠어요'],
    outdoor: ['enjoyed outdoor play', '바깥 놀이를 즐겼어요'],
    cooking: ['joined a cooking activity', '요리 활동에 참여했어요'],
  };
  const MOODS = {
    active: ['participated actively', '적극적으로 참여했어요'],
    kind: ['was kind to friends', '친구들에게 친절했어요'],
    brave: ['spoke English bravely', '용기 내어 영어로 말했어요'],
    focused: ['stayed focused', '집중을 잘했어요'],
    cheerful: ['was cheerful all day', '하루 종일 밝았어요'],
    tired: ['seemed a little tired today', '오늘은 조금 피곤해 보였어요'],
    ate_well: ['ate lunch well', '점심을 잘 먹었어요'],
  };

  function defaultState() {
    return { roster: [], picked: [], stickers: {}, goal: 10, words: DEFAULT_WORDS.slice() };
  }

  function loadState(raw) {
    const d = defaultState();
    if (!raw) return d;
    let s;
    try { s = JSON.parse(raw); } catch (e) { return d; }
    if (!s || typeof s !== 'object') return d;
    return {
      roster: Array.isArray(s.roster) ? s.roster.filter(x => typeof x === 'string') : d.roster,
      picked: Array.isArray(s.picked) ? s.picked : d.picked,
      stickers: s.stickers && typeof s.stickers === 'object' ? s.stickers : d.stickers,
      goal: Number.isInteger(s.goal) && s.goal > 0 ? s.goal : d.goal,
      words: Array.isArray(s.words) && s.words.length ? s.words : d.words,
    };
  }

  function pickNext(roster, picked, rand) {
    rand = rand || Math.random;
    if (!roster.length) return { name: null, picked: [] };
    let done = picked.filter(n => roster.includes(n));
    let left = roster.filter(n => !done.includes(n));
    if (!left.length) { done = []; left = roster.slice(); }
    const name = left[Math.floor(rand() * left.length)];
    return { name, picked: done.concat(name) };
  }

  function addSticker(stickers, name, goal) {
    const count = (stickers[name] || 0) + 1;
    return { stickers: Object.assign({}, stickers, { [name]: count }), reachedGoal: count >= goal };
  }

  function pruneStickers(stickers, roster) {
    const out = {};
    roster.forEach(n => { if (stickers[n] != null) out[n] = stickers[n]; });
    return out;
  }

  function circleSentence(date, weather, feeling) {
    return `Today is ${DAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${date.getDate()}. ` +
      `It is ${weather}. I feel ${feeling}.`;
  }

  function joinEn(list) {
    if (list.length <= 1) return list.join('');
    return list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
  }

  // "…했어요", "…했어요" → "…했고, …했어요"
  function joinKo(list) {
    return list.map((s, i) => i < list.length - 1 ? s.replace(/어요$/, '고,') : s).join(' ');
  }

  function makeNote(opts) {
    const name = (opts.name || '').trim();
    const en = [], ko = [];
    const who = name || 'Your child';
    const whoKo = name ? `${name}(이)는` : '아이는';
    const acts = (opts.activities || []).map(k => ACTIVITIES[k]).filter(Boolean);
    const moods = (opts.moods || []).map(k => MOODS[k]).filter(Boolean);
    if (acts.length) {
      en.push(`Today, ${who} ${joinEn(acts.map(a => a[0]))}.`);
      ko.push(`오늘 ${whoKo} ${joinKo(acts.map(a => a[1]))}.`);
    } else {
      en.push(`${who} had a good day at school today.`);
      ko.push(`오늘 ${whoKo} 유치원에서 즐거운 하루를 보냈어요.`);
    }
    if (moods.length) {
      en.push(`${name ? name : 'Your child'} ${joinEn(moods.map(m => m[0]))}.`);
      ko.push(joinKo(moods.map(m => m[1])) + '.');
    }
    en.push('Thank you!');
    ko.push('감사합니다!');
    return { en: en.join(' '), ko: ko.join(' ') };
  }

  function formatTime(sec) {
    sec = Math.max(0, Math.round(sec));
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  }

  const api = { defaultState, loadState, pickNext, addSticker, pruneStickers,
    circleSentence, makeNote, formatTime, ACTIVITIES, MOODS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Logic = api;
})(this);
