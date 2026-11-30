'use strict';
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffleArr = (arr) => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
};
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const KEY = {
  dex: 'mugyu-dex',
  chal: 'mugyu-challenge',
  tut: 'mugyu-tutorial',
  fish: 'mugyu-fish-total',
  gems: 'mugyu-gems',
  owned: 'mugyu-owned',
  lv: 'mugyu-cat-lv',
  plus: 'mugyu-plus',
  cap: 'mugyu-lvcap',
  mata: 'mugyu-matatabi',
  rusu: 'mugyu-rusu',
  rank: 'mugyu-rankexp',
  pity: 'mugyu-pity',
  streak: 'mugyu-streak',
  team: 'mugyu-team2',
  stars: 'mugyu-stars3',
  hard: 'mugyu-hard',
  bgm: 'mugyu-bgm',
  se: 'mugyu-se',
  skc: 'mugyu-skillconfirm',
  gmi: 'mugyu-gimmicktip',
  seen: 'mugyu-rules-seen2',
  prologue: 'mugyu-prologue',
  storyw: 'mugyu-story-world',
  storyRep: 'mugyu-story-repeat',
  towerRun: 'mugyu-tower-run',
  gift: 'mugyu-gem-gift',
  qLife: 'mugyu-qstats2',
  qDaily: 'mugyu-qdaily2',
  qTier: 'mugyu-qtier2',
  login: 'mugyu-login',
  advent: 'mugyu-advent',
  newsSeen: 'mugyu-newsseen',
  whatsnew: 'mugyu-whatsnew',
  review: 'mugyu-review',       // レビューのお願いを出したバージョン   // 2026-11-25 イベントのアドベントカレンダー { id, n: 受け取った日数, last: '日付' }
  daily: 'mugyu-daily',
  tower: 'mugyu-tower',
  iap: 'mugyu-iap',
  adGacha: 'mugyu-adgacha',
  homeBg: 'mugyu-homebg',
  event: 'mugyu-event',
  notify: 'mugyu-notify',
};
const Native = {
  bridge(name) {
    return (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers[name]) || null;
  },
  post(payload) {
    const b = this.bridge('mugyu');
    if (!b) return false;
    try { b.postMessage(payload); return true; } catch (e) { return false; }
  },
  share(el, text) {
    const b = this.bridge('mugyu');
    if (b && el) {
      document.body.classList.add('snapping');
      void document.body.offsetWidth;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        this.post({ type: 'share', text, rect: { x: r.left, y: r.top, w: r.width, h: r.height } });
        setTimeout(() => document.body.classList.remove('snapping'), 1500);
      }));
      return 'native';
    }
    if (navigator.share) { navigator.share({ text }).catch(() => { /* キャンセル */ }); return 'web'; }
    try { navigator.clipboard.writeText(text); return 'copy'; } catch (e) { return ''; }
  },
  caps: { ads: false, iap: false, app: false },
  waiters: {},
  on: {},
  app() { return !!this.bridge('mugyu'); },
  ad(placement) {
    Track.ev('ad_request', { placement });
    if (S.adFree()) return Promise.resolve(true);
    if (!this.app()) return new Promise((res) => setTimeout(() => res(true), 600));
    if (!this.caps.ads) return Promise.resolve(false);
    return new Promise((res) => { this.waiters['ad:' + placement] = res; this.post({ type: 'ad', action: 'show', placement }); });
  },
  adAvailable() { return S.adFree() || !this.app() || this.caps.ads; },
  iap(action, id) { return this.post({ type: 'iap', action, id: id || '' }); },
  notify(action, items) { return this.post({ type: 'notify', action, items: items || [] }); },
  haptic(type) {
    const b = this.bridge('vibrate');
    if (b) { try { b.postMessage(type); } catch (e) { /* noop */ } return; }
    try { if (navigator.vibrate) navigator.vibrate(type === 'heavy' ? 30 : type === 'success' ? [16, 24, 16] : 8); } catch (e) { /* noop */ }
  },
};
window.__native = function (ev) {
  try {
    if (!ev || !ev.type) return false;
    if (ev.type === 'caps') { Object.assign(Native.caps, ev.caps || {}); if (ev.caps && ev.caps.se) SE.setList(ev.caps.se); if (Native.on.caps) Native.on.caps(); return true; }
    if (ev.type === 'adResult') {
      const w = Native.waiters['ad:' + ev.placement];
      delete Native.waiters['ad:' + ev.placement];
      if (w) w(!!ev.ok);
      if (ev.ok) Track.ev('ad_reward', { placement: ev.placement });
      return true;
    }
    const fn = Native.on[ev.type];
    return fn ? fn(ev) === true : false;
  } catch (e) { console.error(e); return false; }
};
const Track = {
  ev(name, params) {
    const b = Native.bridge('mugyu');
    if (b) { try { b.postMessage({ type: 'track', name, params: params || {} }); } catch (e) { /* noop */ } }
  },
};
const Store = {
  get(key, def) {
    let raw = null;
    try { raw = localStorage.getItem(key); } catch (e) { return def; }
    if (raw === null || raw === undefined) return def;
    try { return JSON.parse(raw); } catch (e) { return raw; }
  },
  set(key, val) {
    try { localStorage.setItem(key, typeof val === 'string' ? val : JSON.stringify(val)); } catch (e) { /* noop */ }
  },
};
(function hookNativeSave() {
  let proto, rawSet;
  try { proto = Storage.prototype; rawSet = proto.setItem; } catch (e) { return; }
  let timer = 0;
  function snapshot() {
    const data = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf('mugyu-') === 0) data[k] = localStorage.getItem(k);
      }
    } catch (e) { return; }
    Native.post({ type: 'save', json: JSON.stringify(data) });
  }
  window.__mugyuPushSave = snapshot;
  proto.setItem = function (k, v) {
    rawSet.call(this, k, String(v));
    if (window.__mugyuRestoring || this !== localStorage) return;
    if (String(k).indexOf('mugyu-') !== 0) return;
    clearTimeout(timer);
    timer = setTimeout(snapshot, 60);
  };
  window.__mugyuRestore = function (raw) {
    window.__mugyuRestoring = true;
    try {
      const data = typeof raw === 'string' ? JSON.parse(raw) : (raw || {});
      Object.keys(data).forEach((k) => rawSet.call(localStorage, k, String(data[k])));
    } catch (e) { /* noop */ }
    window.__mugyuRestoring = false;
    try { if (window.UI && UI.afterRestore) UI.afterRestore(); } catch (e) { console.error(e); }
  };
})();
const S = {
  num(key, def) { const v = Number(Store.get(key, def)); return Number.isFinite(v) ? v : def; },
  obj(key) { const v = Store.get(key, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; },
  fish() { return Math.max(0, Math.floor(this.num(KEY.fish, 0))); },
  addFish(n) { Store.set(KEY.fish, Math.max(0, this.fish() + Math.round(n))); },
  gems() { return Math.max(0, Math.floor(this.num(KEY.gems, 0))); },
  addGems(n) { Store.set(KEY.gems, Math.max(0, this.gems() + Math.round(n))); },
  skillConfirm() { const v = Store.get(KEY.skc, 1); return !(v === 0 || v === '0' || v === false); },
  setSkillConfirm(on) { Store.set(KEY.skc, on ? 1 : 0); },
  storyRepeat() { const v = Store.get(KEY.storyRep, 0); return v === 1 || v === '1' || v === true; },
  setStoryRepeat(on) { Store.set(KEY.storyRep, on ? 1 : 0); },
  gimmickTip() { const v = Store.get(KEY.gmi, 1); return !(v === 0 || v === '0' || v === false); },
  setGimmickTip(on) { Store.set(KEY.gmi, on ? 1 : 0); },
  mata() { return Math.max(0, Math.floor(this.num(KEY.mata, 0))); },
  rankExp() { return Math.max(0, Math.floor(this.num(KEY.rank, 0))); },
  rankInfo(exp) {
    let left = exp === undefined ? this.rankExp() : exp, r = 1;
    while (r < RANK_MAX && left >= rankNeed(r)) { left -= rankNeed(r); r++; }
    return { rank: r, into: left, need: r < RANK_MAX ? rankNeed(r) : 0, max: r >= RANK_MAX };
  },
  rank() { return this.rankInfo().rank; },
  addRankExp(n) {
    const before = this.rank();
    Store.set(KEY.rank, this.rankExp() + Math.max(0, Math.round(n)));
    const after = this.rank(), ups = [];
    for (let r = before + 1; r <= after; r++) {
      const gems = r % 5 === 0 ? RANK_GEMS_BIG : RANK_GEMS, fish = rankFish(r);
      this.addGems(gems); this.addFish(fish);
      ups.push({ rank: r, gems, fish });
    }
    return ups;
  },
  addMata(n) { Store.set(KEY.mata, Math.max(0, this.mata() + Math.round(n))); },
  rusuRate() { return RUSU_FISH_BASE + RUSU_FISH_STEP * STAGES.filter((st) => st.idx > 0 && this.unlocked(st.idx, false)).length; },
  rusu() {
    const now = Date.now();
    let t = Number(this.obj(KEY.rusu).t) || 0;
    if (!t || t > now) { t = now; Store.set(KEY.rusu, { t }); }
    const ms = Math.min(now - t, RUSU_MAX_H * 3600e3), h = ms / 3600e3;
    return { ms, full: ms >= RUSU_MAX_H * 3600e3, pct: ms / (RUSU_MAX_H * 3600e3), fish: Math.floor(h * this.rusuRate()), mata: Math.floor(h / RUSU_MATA_H), rate: this.rusuRate(), t };
  },
  claimRusu(mul) {
    const r = this.rusu(); mul = mul || 1;
    if (r.fish < 1) return null;
    this.addFish(r.fish * mul); this.addMata(r.mata * mul);
    Store.set(KEY.rusu, { t: Date.now() });
    return { fish: r.fish * mul, mata: r.mata * mul };
  },
  levels() {
    const raw = this.obj(KEY.lv);
    const out = {};
    CATS.forEach((c) => { const n = raw[c.id] | 0; out[c.id] = n >= 1 && n <= LV_MAX ? n : 1; });
    return out;
  },
  lv(id) { return this.levels()[id] || 1; },
  setLv(id, n) { const all = this.levels(); all[id] = clamp(n, 1, LV_MAX); Store.set(KEY.lv, all); },
  caps() {
    let m = Store.get(KEY.cap, null);
    if (!m || typeof m !== 'object' || Array.isArray(m)) {
      m = {};
      const L = this.levels();
      CATS.forEach((c) => { if (L[c.id] > 1) m[c.id] = Math.min(LV_MAX, Math.floor(L[c.id] / LV_CAP_STEP) * LV_CAP_STEP + LV_CAP_STEP); });
      Store.set(KEY.cap, m);
    }
    return m;
  },
  lvMax(id) { return Math.min(LV_MAX, Math.max(LV_CAP_STEP, this.caps()[id] | 0, Math.ceil(this.lv(id) / LV_CAP_STEP) * LV_CAP_STEP)); },
  capped(id) { const lv = this.lv(id); return lv < LV_MAX && lv >= this.lvMax(id); },
  breakCap(id) {
    if (!this.capped(id)) return { ok: false, reason: 'notyet' };
    const cap = this.lvMax(id), cost = capCost(cap);
    if (this.mata() < cost) return { ok: false, reason: 'mata', cost };
    this.addMata(-cost);
    const m = this.caps(); m[id] = Math.min(LV_MAX, cap + LV_CAP_STEP); Store.set(KEY.cap, m);
    return { ok: true, cap: m[id], cost };
  },
  plus(id) { return clamp(this.obj(KEY.plus)[id] | 0, 0, PLUS_MAX); },
  addPlus(id) { const m = this.obj(KEY.plus); m[id] = Math.min(PLUS_MAX, (m[id] | 0) + 1); Store.set(KEY.plus, m); return m[id]; },
  dexCount() { return CATS.filter((c) => this.owns(c.id)).length; },
  dexClaimed() { const v = Store.get(KEY.dex, []); return Array.isArray(v) ? v : []; },
  dexClaimable() { const n = this.dexCount(), got = this.dexClaimed(); return DEX_TIERS.filter((t) => n >= t.n && got.indexOf(t.n) < 0); },
  claimDex(n) {
    const t = DEX_TIERS.find((x) => x.n === n), got = this.dexClaimed();
    if (!t || this.dexCount() < n || got.indexOf(n) >= 0) return 0;
    got.push(n); Store.set(KEY.dex, got); this.addGems(t.gems); return t.gems;
  },
  chalDone(idx, hard) { return !!this.obj(KEY.chal)[(hard ? 'h' : 'n') + idx]; },
  setChalDone(idx, hard) { const m = this.obj(KEY.chal); m[(hard ? 'h' : 'n') + idx] = 1; Store.set(KEY.chal, m); },
  chalCount(hard) { const m = this.obj(KEY.chal); return Object.keys(m).filter((k) => hard === undefined || k[0] === (hard ? 'h' : 'n')).length; },
  ownedList() { const v = Store.get(KEY.owned, []); return Array.isArray(v) ? v : []; },
  owns(id) {
    const c = CAT_BY_ID[id];
    if (!c) return false;
    return STARTER_CATS.indexOf(id) >= 0 || this.ownedList().indexOf(id) >= 0;
  },
  own(id) { const l = this.ownedList(); if (l.indexOf(id) < 0) { l.push(id); Store.set(KEY.owned, l); } },
  team() {
    let t = Store.get(KEY.team, null);
    if (!t || typeof t !== 'object') {
      const costume = Store.get('mugyu-costume', '');
      const skin = Store.get('mugyu-skin', 'white');
      t = {
        leader: typeof costume === 'string' && costume ? costume : (typeof skin === 'string' && skin ? skin : 'white'),
        a: Store.get('mugyu-support-a', ''),
        b: Store.get('mugyu-support-b', ''),
      };
    }
    const used = [];
    const fix = (id) => {
      if (typeof id === 'string' && CAT_BY_ID[id] && this.owns(id) && used.indexOf(id) < 0) { used.push(id); return id; }
      const alt = CATS.map((c) => c.id).find((x) => this.owns(x) && used.indexOf(x) < 0) || 'white';
      used.push(alt);
      return alt;
    };
    const clean = { leader: fix(t.leader), a: fix(t.a), b: fix(t.b) };
    if (JSON.stringify(clean) !== JSON.stringify(Store.get(KEY.team, null))) Store.set(KEY.team, clean);
    return clean;
  },
  setTeam(t) { Store.set(KEY.team, t); },
  plusBonus(id) { return 0.10 * this.plus(id); },
  statMul(id) { return (1 + 0.06 * (this.lv(id) - 1)) * (1 + this.plusBonus(id)); },
  teamStats() {
    const t = this.team();
    let mul = 0, plus = 0;
    [['leader', 0.5], ['a', 0.25], ['b', 0.25]].forEach(([k, w]) => { mul += this.statMul(t[k]) * w; plus += this.plusBonus(t[k]) * w; });
    return { mul, hp: Math.round(1000 * mul), atk: mul, fishMul: 1 + plus };
  },
  catHp(id) { return Math.round(1000 * this.statMul(id)); },
  catAtk(id) { return Math.round(100 * this.statMul(id)); },
  starsRaw() {
    const cur = Store.get(KEY.stars, null);
    if (cur && typeof cur === 'object' && !Array.isArray(cur)) return cur;
    const old = Store.get('mugyu-stars2', null);
    if (old && typeof old === 'object' && !Array.isArray(old)) {
      const move = (m) => { const out = {}; Object.keys(m || {}).forEach((k) => { const i = k | 0, w = Math.floor(i / 4), s = i % 4; out[w * STAGES_PER_WORLD + [0, 1, 2, 4][s]] = clamp(m[k] | 0, 1, 3); }); return out; };
      const raw = { n: move(old.n), h: move(old.h) };
      Store.set(KEY.stars, raw);
      return raw;
    }
    const conv = (k) => {
      const a = Store.get(k, []); const m = {};
      if (a && typeof a === 'object') for (let i = 0; i < STAGES.length; i++) { const v = a[i] | 0; if (v > 0) m[i] = clamp(v, 1, 3); }
      return m;
    };
    const raw = { n: conv('mugyu-stars'), h: conv('mugyu-stars-hard') };
    Store.set(KEY.stars, raw);
    return raw;
  },
  stars(hard) { const m = this.starsRaw()[hard ? 'h' : 'n']; return m && typeof m === 'object' ? m : {}; },
  starOf(idx, hard) { return this.stars(hard)[idx] | 0; },
  setStars(idx, hard, n) {
    const raw = this.starsRaw(); const k = hard ? 'h' : 'n';
    raw[k] = raw[k] && typeof raw[k] === 'object' ? raw[k] : {};
    raw[k][idx] = Math.max(raw[k][idx] | 0, n);
    Store.set(KEY.stars, raw);
  },
  starTotal() {
    const sum = (m) => Object.keys(m).reduce((a, k) => a + (m[k] | 0), 0);
    return sum(this.stars(false)) + sum(this.stars(true));
  },
  worldStars(w, hard) { return STAGES.filter((st) => st.world === w).reduce((a, st) => a + this.starOf(st.idx, hard), 0); },
  gateNeed(idx) { const st = STAGES[idx]; return st && st.world > 0 && st.no === 1 ? WORLD_GATE_STARS : 0; },
  gateOpen(idx) { const need = this.gateNeed(idx); return !need || this.worldStars(STAGES[idx].world - 1, false) >= need; },
  unlocked(idx, hard) {
    if (this.starOf(idx, hard) > 0) return true;
    if (!hard) return idx === 0 || (this.starOf(idx - 1, false) > 0 && this.gateOpen(idx));
    return this.starOf(idx, false) > 0 && (idx === 0 || this.starOf(idx - 1, true) > 0);
  },
  recLv(idx, hard) { return Math.min(LV_MAX, 1 + Math.round(idx * REC_LV_STEP) + (hard ? 5 : 0)); },
  streak() { return Math.max(0, this.num(KEY.streak, 0) | 0); },
  setStreak(n) { Store.set(KEY.streak, Math.max(0, n | 0)); },
  hard() { const v = Store.get(KEY.hard, 0); return v === 1 || v === '1' || v === true; },
  setHard(on) { Store.set(KEY.hard, on ? 1 : 0); },
  pity() { return clamp(this.num(KEY.pity, 0) | 0, 0, PITY_AT); },
  setPity(n) { Store.set(KEY.pity, clamp(n | 0, 0, PITY_AT)); },
  dayNo() { const d = new Date(); return Math.round(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5); },
  dailyInfo() {
    const n = this.dayNo(), mod = DAILY_MODS[n % DAILY_MODS.length];
    let idx = 0;
    for (let i = 0; i < STAGES.length; i++) if (this.recLv(i, false) <= this.teamLevel()) idx = i;
    idx = Math.max(0, idx - (n % 2));
    return { idx, mod, gems: DAILY_GEMS + (mod.gemBonus || 0), done: this.obj(KEY.daily).date === Quest.today() };
  },
  setDailyDone() { Store.set(KEY.daily, { date: Quest.today() }); },
  towerBest() { return Math.max(0, this.obj(KEY.tower).best | 0); },
  setTowerBest(n) { if (n > this.towerBest()) Store.set(KEY.tower, { best: n | 0 }); },
  towerRun() { const o = Store.get(KEY.towerRun, null); return o && o.floor > 1 ? o : null; },
  setTowerRun(o) { Store.set(KEY.towerRun, o); },
  clearTowerRun() { Store.set(KEY.towerRun, {}); },
  iap() { const o = this.obj(KEY.iap); return { txns: Array.isArray(o.txns) ? o.txns : [], adfree: !!o.adfree, bonus: !!o.bonus }; },
  setIap(o) { Store.set(KEY.iap, o); },
  adFree() { return this.iap().adfree; },
  homeBg() { return this.adFree() && Store.get(KEY.homeBg, 'day') === 'night' ? 'night' : 'day'; },
  setHomeBg(v) { Store.set(KEY.homeBg, v === 'night' ? 'night' : 'day'); },
  giveCat(id) {
    if (!this.owns(id)) { this.own(id); return { isNew: true, note: tr('🎉 NEW！ ねこ編成で仲間にしよう') }; }
    if (this.plus(id) >= PLUS_MAX) {
      const rw = DUPE_REWARD[(CAT_BY_ID[id] && CAT_BY_ID[id].star) || 1] || DUPE_REWARD[1];
      if (rw.fish) this.addFish(rw.fish);
      if (rw.gems) this.addGems(rw.gems);
      if (rw.mata) this.addMata(rw.mata);
      const got = [rw.gems ? `💎+${rw.gems}` : '', rw.fish ? `🐟+${rw.fish}` : '', rw.mata ? `🫒+${rw.mata}` : ''].filter(Boolean).join(' ');
      return { note: tr`限界突破は上限！ お返し ${got}`, dupeMax: true };
    }
    const n = this.addPlus(id);
    const open = PROFILE_UNLOCK.find((u) => u.plus === n);
    return { note: tr('✨限界突破 +1（全ステータス+10%！）'), sub: tr`いまの限界突破：+${n}／${PLUS_MAX}` + (open ? tr('　') + tr`📖 プロフィール「${open.label}」が開いた！` : '') };
  },
  adGachaLeft() { const o = this.obj(KEY.adGacha); return o.date === Quest.today() ? Math.max(0, AD_GACHA_PER_DAY - (o.n | 0)) : AD_GACHA_PER_DAY; },
  useAdGacha() { const left = this.adGachaLeft(); Store.set(KEY.adGacha, { date: Quest.today(), n: AD_GACHA_PER_DAY - left + 1 }); },
  dayOf(str) { const [y, m, d] = str.split('-').map(Number); return Math.round(new Date(y, m - 1, d).getTime() / 864e5); },
  event() {
    const today = this.dayNo();
    const force = /[?&]event=1/.test(location.search);
    const ev = EVENTS.find((e, i) => (force && i === 0) || (today >= this.dayOf(e.start) && today <= this.dayOf(e.end)));
    if (!ev) return null;
    return { ev, daysLeft: force ? 9 : this.dayOf(ev.end) - today + 1 };
  },
  eventState(ev) {
    const o = this.obj(KEY.event);
    return o.id === ev.id ? { id: ev.id, candy: o.candy | 0, bought: o.bought || {}, clears: o.clears | 0, firsts: o.firsts || {} } : { id: ev.id, candy: 0, bought: {}, clears: 0, firsts: {} };
  },
  eventIdx(stage) {
    let idx = 0;
    for (let i = 0; i < STAGES.length; i++) if (this.recLv(i, false) <= this.teamLevel()) idx = i;
    return Math.max(0, Math.min(STAGES.length - 1, Math.max((stage && stage.min) | 0, idx + ((stage && stage.lv) | 0))));
  },
  eventStageOpen(st) {
    if (!st || !st.from || /[?&]event=1/.test(location.search)) return true;
    return this.dayNo() >= this.dayOf(st.from);
  },
  setEventState(st) { Store.set(KEY.event, st); },
  advent(ev) { const o = this.obj(KEY.advent); return o.id === ev.id ? { id: ev.id, n: Math.max(0, o.n | 0), last: o.last || '' } : { id: ev.id, n: 0, last: '' }; },
  adventInfo() {
    const e = this.event();
    if (!e || !e.ev.advent) return null;
    const a = this.advent(e.ev), total = e.ev.advent.length;
    return { ev: e.ev, n: a.n, total, pending: a.n < total && a.last !== Quest.today() };
  },
  claimAdvent() {
    const info = this.adventInfo();
    if (!info || !info.pending) return null;
    const r = info.ev.advent[info.n];
    if (r.fish) this.addFish(r.fish);
    if (r.gems) this.addGems(r.gems);
    if (r.mata) this.addMata(r.mata);
    if (r.candy) { const st = this.eventState(info.ev); st.candy += r.candy; this.setEventState(st); }
    Store.set(KEY.advent, { id: info.ev.id, n: info.n + 1, last: Quest.today() });
    return { day: info.n, r, ev: info.ev };
  },
  login() { const o = this.obj(KEY.login); return { last: o.last || '', n: Math.max(0, o.n | 0) }; },
  loginPending() { return this.login().last !== Quest.today(); },
  claimLogin() {
    const o = this.login();
    if (o.last === Quest.today()) return null;
    const day = o.n % LOGIN_BONUS.length, r = LOGIN_BONUS[day];
    if (r.fish) this.addFish(r.fish);
    if (r.gems) this.addGems(r.gems);
    Store.set(KEY.login, { last: Quest.today(), n: o.n + 1 });
    return { day, r };
  },
  teamLevel() {
    const t = this.team();
    return Math.round((this.lv(t.leader) + this.lv(t.a) + this.lv(t.b)) / 3);
  },
  levelUp(id) {
    const lv = this.lv(id);
    if (lv >= LV_MAX) return { ok: false, reason: 'max' };
    if (lv >= this.lvMax(id)) return { ok: false, reason: 'cap' };
    const cost = lvCost(lv);
    if (this.fish() < cost) return { ok: false, reason: 'fish', cost };
    const before = { hp: this.catHp(id), atk: this.catAtk(id) };
    this.addFish(-cost);
    this.setLv(id, lv + 1);
    Quest.note('levelups', 1);
    return { ok: true, cost, before, after: { hp: this.catHp(id), atk: this.catAtk(id) }, lv: lv + 1 };
  },
};
const Quest = {
  today() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); },
  life() { return S.obj(KEY.qLife); },
  daily() {
    let d = Store.get(KEY.qDaily, null);
    if (!d || typeof d !== 'object' || d.date !== this.today()) {
      d = { date: this.today(), p: {}, claimed: {} };
      Store.set(KEY.qDaily, d);
    }
    d.p = d.p || {}; d.claimed = d.claimed || {};
    return d;
  },
  note(kind, n) {
    const add = n === undefined ? 1 : n;
    const l = this.life(); l[kind] = (l[kind] || 0) + add; Store.set(KEY.qLife, l);
    const d = this.daily(); d.p[kind] = (d.p[kind] || 0) + add; Store.set(KEY.qDaily, d);
  },
  lifeProgress(id) { return id === 'stars' ? S.starTotal() : id === 'chal' ? S.chalCount() : (this.life()[id] || 0); },
  lifeTier(id) { return S.obj(KEY.qTier)[id] | 0; },
  grant(reward) { if (reward.fish) S.addFish(reward.fish); if (reward.gems) S.addGems(reward.gems); if (reward.mata) S.addMata(reward.mata); },
  claimDaily(id) {
    const q = DAILY_QUESTS.find((x) => x.id === id); const d = this.daily();
    if (!q || d.claimed[id] || (d.p[id] || 0) < q.target) return false;
    d.claimed[id] = 1; Store.set(KEY.qDaily, d); this.grant(q.reward); return true;
  },
  claimLife(id) {
    const q = LIFE_QUESTS.find((x) => x.id === id); const tier = this.lifeTier(id);
    if (!q || tier >= q.tiers.length || this.lifeProgress(id) < q.tiers[tier]) return false;
    const t = S.obj(KEY.qTier); t[id] = tier + 1; Store.set(KEY.qTier, t); this.grant(q.rewards[tier]); return true;
  },
  hasClaimable() {
    const d = this.daily();
    if (DAILY_QUESTS.some((q) => !d.claimed[q.id] && (d.p[q.id] || 0) >= q.target)) return true;
    return LIFE_QUESTS.some((q) => { const t = this.lifeTier(q.id); return t < q.tiers.length && this.lifeProgress(q.id) >= q.tiers[t]; });
  },
};
const Assets = {
  img: {},
  files: { icons1: 'icons_home.webp', icons2: 'icons_menu.webp', homebg: 'home_bg.jpg', gachabg: 'gacha_bg_rare.jpg', gachabg2: 'gacha_bg_normal.jpg', gacharare: 'gacha_rare.png', gachanormal: 'gacha_normal.png', logo: 'logo.webp', bg1: 'battle_bg_1.jpg', bg2: 'battle_bg_2.jpg', bg3: 'battle_bg_3.jpg', bg4: 'battle_bg_4.jpg', bg5: 'battle_bg_5.jpg', bg6: 'battle_bg_6.jpg' },
  failed: [],
  load(onProgress) {
    const entries = Object.keys(SHEETS).map((k) => [k, SHEETS[k].src]).concat(Object.keys(this.files).map((k) => [k, this.files[k]]));
    let done = 0;
    return Promise.all(entries.map(([key, src]) => new Promise((res) => {
      const im = new Image();
      const fin = () => { done++; if (onProgress) onProgress(done / entries.length); res(); };
      im.onload = () => { this.img[key] = im; fin(); };
      im.onerror = () => { this.img[key] = null; this.failed.push(src); console.error(tr('画像を読み込めません: ') + src); fin(); };
      im.src = src;
    })));
  },
};
function sheetOf(id) { const c = CAT_BY_ID[id]; return c && c.sheet ? c.sheet : c && c.rare ? 'rare' : 'cats'; }
function cellAspect(sheet) {
  const s = SHEETS[sheet], im = Assets.img[sheet];
  return im ? (im.naturalWidth / s.cols) / (im.naturalHeight / s.rows) : 1;
}
function sprStyle(sheet, name) {
  const s = SHEETS[sheet], c = CELL[sheet][name];
  const px = s.cols > 1 ? (c[0] / (s.cols - 1)) * 100 : 0;
  const py = s.rows > 1 ? (c[1] / (s.rows - 1)) * 100 : 0;
  return `background-image:url(${s.src});background-size:${s.cols * 100}% ${s.rows * 100}%;background-position:${px}% ${py}%;aspect-ratio:${cellAspect(sheet).toFixed(4)}`;
}
function spr(sheet, name, cls) { return `<div class="spr ${cls || ''}" style="${sprStyle(sheet, name)}"></div>`; }
function catSpr(id, cls) { return spr(sheetOf(id), id, cls); }
function faceSpr(id, pose, cls) { return Assets.img['f_' + id] ? spr('f_' + id, pose || 'idle', cls) : catSpr(id, cls); }
function drawCell(g, sheet, name, cx, cy, w, h) {
  const s = SHEETS[sheet], im = Assets.img[sheet], c = CELL[sheet] && CELL[sheet][name];
  if (!im || !c) return false;
  const cw = im.naturalWidth / s.cols, ch = im.naturalHeight / s.rows;
  const hh = h === undefined ? w * ch / cw : h;
  g.drawImage(im, c[0] * cw, c[1] * ch, cw, ch, cx - w / 2, cy - hh / 2, w, hh);
  return true;
}
const SE_NAMES = ['se_tap', 'se_back', 'se_link', 'se_pop', 'se_make', 'se_bomb', 'se_shot', 'se_hit', 'se_bighit', 'se_mega',
  'se_shield', 'se_hurt', 'se_skill', 'se_heal', 'se_coin', 'se_wave', 'se_boss', 'se_gacha_spin', 'se_gacha_open',
  'se_meow1', 'se_meow2', 'se_meow3'];
const SE = {
  on: true,
  have: new Set(),
  web: {},
  init() {
    const v = Store.get(KEY.se, 1); this.on = !(v === 0 || v === '0' || v === false);
    if (Native.bridge('mugyu')) return;
    if (!/^https?:/.test(location.protocol)) return;
    SE_NAMES.forEach((n) => {
      fetch(n + '.m4a', { method: 'HEAD' }).then((r) => {
        if (!r.ok) return;
        const a = new Audio(n + '.m4a'); a.preload = 'auto';
        this.web[n] = a; this.have.add(n);
      }).catch(() => { /* ない音は電子音のまま */ });
    });
  },
  setList(list) { this.have = new Set(list || []); },
  toggle() { this.on = !this.on; Store.set(KEY.se, this.on ? 1 : 0); return this.on; },
  play(name, rate, vol) {
    if (!this.on) return true;
    if (!this.have.has(name)) return false;
    rate = rate || 1; vol = vol === undefined ? 1 : vol;
    if (Native.bridge('mugyu')) return Native.post({ type: 'se', name, rate, vol });
    const base = this.web[name];
    if (!base) return false;
    try {
      const a = base.cloneNode();
      a.volume = Math.max(0, Math.min(1, vol));
      a.playbackRate = rate; a.preservesPitch = false; a.webkitPreservesPitch = false;
      const p = a.play(); if (p && p.catch) p.catch(() => {});
      return true;
    } catch (e) { return false; }
  },
  any(names, rate, vol) {
    const ok = names.filter((n) => this.have.has(n));
    return ok.length ? this.play(ok[Math.floor(Math.random() * ok.length)], rate, vol) : false;
  },
};
const SFX = (() => {
  let ac = null, master = null;
  const SCALE7 = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77];
  function ctx() {
    if (ac) return ac;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ac = new AC(); master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination); } catch (e) { ac = null; }
    return ac;
  }
  function unlock() { const a = ctx(); if (a && a.state !== 'running') { try { a.resume(); } catch (e) { /* noop */ } } }
  function tone(f, d, type, v, to, delay) {
    if (!SE.on) return;
    const a = ctx();
    if (!a || a.state !== 'running') return;
    const t = a.currentTime + (delay || 0);
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v || 0.07, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + d + 0.03);
  }
  function noise(d, v, freq) {
    if (!SE.on) return;
    const a = ctx();
    if (!a || a.state !== 'running') return;
    const len = Math.floor(a.sampleRate * d);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1200;
    const g = a.createGain(); g.gain.value = v || 0.1;
    src.connect(f); f.connect(g); g.connect(master); src.start();
  }
  return {
    unlock, tone, noise,
    note(i) { const k = clamp(i, 0, 14); tone(SCALE7[k % 7] * Math.pow(2, Math.floor(k / 7)), 0.16, 'triangle', 0.09); tone(SCALE7[k % 7] * Math.pow(2, Math.floor(k / 7)) * 2, 0.1, 'sine', 0.025); },
    undo(i) { tone(SCALE7[clamp(i, 0, 6) % 7] * 0.8, 0.07, 'sine', 0.04); },
    click() { tone(660, 0.07, 'square', 0.03); tone(990, 0.06, 'square', 0.02, 0, 0.04); },
    back() { tone(520, 0.08, 'square', 0.03, 380); },
    pop(n) { noise(0.12, 0.09, 1800); tone(380 + n * 40, 0.14, 'sine', 0.08, 880 + n * 40); },
    shot() { tone(900, 0.28, 'sawtooth', 0.04, 260); },
    mega() { tone(300, 0.42, 'sawtooth', 0.06, 1400); tone(150, 0.45, 'square', 0.04, 600); },
    hit() { noise(0.18, 0.13, 500); tone(180, 0.16, 'square', 0.07, 80); },
    bigHit() { noise(0.35, 0.18, 350); tone(120, 0.3, 'sawtooth', 0.09, 50); },
    bomb() { noise(0.45, 0.2, 400); tone(110, 0.4, 'sawtooth', 0.1, 40); tone(660, 0.2, 'triangle', 0.05, 1320); },
    make() { [660, 880, 1175].forEach((f, i) => tone(f, 0.12, 'triangle', 0.07, 0, i * 0.06)); },
    breakShield() { noise(0.4, 0.2, 2400); [880, 1175, 1568].forEach((f, i) => tone(f, 0.25, 'square', 0.05, 0, i * 0.05)); },
    hurt() { noise(0.3, 0.16, 300); tone(140, 0.3, 'sawtooth', 0.08, 55); },
    skill() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.2, 'triangle', 0.08, 0, i * 0.06)); },
    heal() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.22, 'sine', 0.07, 0, i * 0.07)); },
    coin() { tone(1175, 0.08, 'square', 0.04); tone(1568, 0.18, 'square', 0.04, 0, 0.07); },
    win() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, 0, i * 0.11)); },
    lose() { [440, 392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.08, 0, i * 0.16)); },
    meow() { const k = 0.9 + Math.random() * 0.25; tone(640 * k, 0.07, 'triangle', 0.05, 1050 * k); tone(1050 * k, 0.16, 'triangle', 0.055, 720 * k, 0.06); tone(2100 * k, 0.1, 'sine', 0.012, 1450 * k, 0.06); },
    gachaSpin() { for (let i = 0; i < 8; i++) tone(300 + (i % 4) * 80, 0.07, 'square', 0.03, 0, i * 0.09); },
    reward() { [659, 880, 1175, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, 0, i * 0.07)); },
    gachaOpen() { [523, 784, 1046, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.09, 0, i * 0.09)); },
    wave() { tone(392, 0.12, 'square', 0.05); tone(523, 0.12, 'square', 0.05, 0, 0.1); tone(784, 0.25, 'square', 0.05, 0, 0.2); },
    boss() { tone(110, 0.6, 'sawtooth', 0.08, 90); tone(165, 0.6, 'sawtooth', 0.06, 130, 0.1); noise(0.5, 0.1, 250); },
  };
})();
(function () {
  const MAJ = [0, 2, 4, 5, 7, 9, 11, 12];
  const map = {
    click: () => SE.play('se_tap', 1, 0.7),
    back: () => (SE.have.has('se_back') ? SE.play('se_back', 1, 0.7) : SE.play('se_tap', 0.85, 0.6)),
    note: (i) => SE.play('se_link', Math.pow(2, MAJ[clamp(i, 0, 14) % 8] / 12), 0.55),
    undo: () => SE.play('se_link', 0.8, 0.3),
    pop: (n) => SE.play('se_pop', 1 + Math.min(n || 0, 10) * 0.025, 0.8),
    make: () => SE.play('se_make', 1, 0.8),
    bomb: () => SE.play('se_bomb', 1, 0.9),
    shot: () => SE.play('se_shot', 1, 0.6),
    mega: () => SE.play('se_mega', 1, 0.9),
    hit: () => SE.play('se_hit', 0.95 + Math.random() * 0.1, 0.8),
    bigHit: () => SE.play('se_bighit', 1, 0.9),
    breakShield: () => SE.play('se_shield', 1, 0.9),
    hurt: () => SE.play('se_hurt', 1, 0.8),
    skill: () => SE.play('se_skill', 1, 0.9),
    heal: () => SE.play('se_heal', 1, 0.8),
    coin: () => SE.play('se_coin', 1, 0.7),
    wave: () => SE.play('se_wave', 1, 0.8),
    boss: () => SE.play('se_boss', 1, 0.9),
    gachaSpin: () => SE.play('se_gacha_spin', 1, 0.8),
    gachaOpen: () => SE.play('se_gacha_open', 1, 0.9),
    reward: () => SE.play('se_coin', 1, 0.8),
    meow: () => SE.any(['se_meow1', 'se_meow2', 'se_meow3'], 0.96 + Math.random() * 0.08, 0.8),
  };
  Object.keys(map).forEach((k) => {
    const synth = SFX[k];
    SFX[k] = (...args) => { if (!map[k](...args)) synth(...args); };
  });
})();
const BGM_FILES = { home: 'bgm_home.m4a', battle: 'bgm_battle.m4a', boss: 'bgm_boss.m4a' };
const Bgm = {
  on: true, kind: 'home', audio: null, file: '', jingleAudio: null, inJingle: false,
  init() { const v = Store.get(KEY.bgm, 1); this.on = !(v === 0 || v === '0' || v === false); this.apply(); },
  play(kind) {
    if (!BGM_FILES[kind]) kind = 'home';
    if (kind === this.kind) return;
    this.kind = kind;
    this.stopJingle();
    this.apply();
  },
  jingle(name, after) {
    this.kind = BGM_FILES[after] ? after : 'home';
    if (!this.on) return;
    if (Native.bridge('mugyu')) { Native.post({ type: 'jingle', name, after: this.kind }); return; }
    this.stopJingle();
    this.inJingle = true;
    if (this.audio) this.audio.pause();
    const a = new Audio('jingle_' + name + '.m4a');
    a.volume = 0.6;
    const back = () => { if (this.jingleAudio === a) { this.jingleAudio = null; this.inJingle = false; this.apply(); } };
    a.onended = back;
    a.onerror = back;
    this.jingleAudio = a;
    const p = a.play();
    if (p && p.catch) p.catch(back);
  },
  stopJingle() { if (this.jingleAudio) this.jingleAudio.pause(); this.jingleAudio = null; this.inJingle = false; },
  apply() {
    if (Native.bridge('mugyu')) { Native.post({ type: 'bgm', on: this.on, kind: this.kind }); return; }
    if (!this.on) { if (this.audio) this.audio.pause(); this.stopJingle(); return; }
    if (this.inJingle) return;
    const file = BGM_FILES[this.kind];
    if (!this.audio || this.file !== file) {
      if (this.audio) this.audio.pause();
      const a = new Audio(file);
      a.loop = true; a.volume = 0.45;
      this.audio = a; this.file = file;
    }
    const p = this.audio.play();
    if (p && p.catch) p.catch(() => { /* 最初のタップで再開する */ });
  },
  kick() { if (this.on && !Native.bridge('mugyu') && !this.inJingle && this.audio && this.audio.paused) this.apply(); },
  toggle() { this.on = !this.on; Store.set(KEY.bgm, this.on ? 1 : 0); this.apply(); return this.on; },
};
const ICON_OF = {
  '🐾': 'team', '🎰': 'gacha', '🎯': 'mission', '📖': 'dex', '❓': 'help', '🔊': 'bgm', '🔇': 'bgmoff', '⚙': 'gear',
  '📅': 'daily', '🗼': 'tower', '🗺': 'map', '🏠': 'home', '🔄': 'retry', '📤': 'share',
  '🐟': 'fish', '💎': 'gem', '❤': 'hp', '⚔': 'atk', '👑': 'leader', '✨': 'plus',
  '🎁': 'gift', '📺': 'tv', '🎟': 'ticket', '⚡': 'up', '🔒': 'lock', '🛒': 'shop',
  '🔥': 'fire', '🏆': 'trophy', '📋': 'rates', '⏸': 'pause', '☀': 'sun', '🌙': 'moon', '👆': 'hand', '🍬': 'candy', '🫒': 'mata',
  '🎅': 'santa', '🎍': 'kadomatsu', '📢': 'news', '🍡': 'mochi',
  '🛋': 'sofa', '🛁': 'bath', '🌷': 'tulip', '🏰': 'castle', '🍰': 'cake', '🚀': 'rocket', '🌌': 'galaxy', '🎄': 'xmas',
  '🎣': 'rod', '🎉': 'party', '💗': 'heart', '💡': 'bulb', '🧊': 'ice', '😵': 'dizzy', '🔀': 'shuffle', '✅': 'check',
  '⏱': 'timer', '⏳': 'timer', '💔': 'pinch', '🔘': 'onecolor', '🔗': 'chain', '💖': 'hpkeep', '💥': 'bombs', '🎨': 'palette', '🚫': 'noskill',
  '💤': 'sk-nap', '🥫': 'sk-snack', '📦': 'sk-box', '👊': 'sk-punch', '💰': 'sk-coin',
  '🍼': 'sk-barrier', '🍤': 'sk-tempura', '🌀': 'sk-shadow', '⚜': 'sk-order', '🛸': 'sk-warp',
  '🌸': 'sk-petal', '✚': 'sk-cross', '🥔': 'sk-roll', '🌊': 'sk-wave', '🫖': 'sk-tea',
  '🍞': 'sk-bread', '🪄': 'sk-magic', '☃': 'sk-freeze', '👼': 'sk-wing', '☄': 'sk-breath',
  '🌩': 'sk-thunder', '🎩': 'sk-moon',
  '🔴': 'c-red', '🔵': 'c-blue', '🟡': 'c-yellow', '🟢': 'c-green', '🟣': 'c-purple',
  '🫧': 'g-foam', '🌱': 'g-grass', '💣': 'g-timer', '🍦': 'g-cream',
};
const ICON_RE = new RegExp('(' + Object.keys(ICON_OF).sort((a, b) => b.length - a.length).join('|') + ')️?', 'gu');
const ICON_SEL = 'button, h3, .pill';
const ICON_SKIP = '.no-icon, script, style, textarea';
function iconLeadHost(n) {
  const host = n.parentElement && n.parentElement.closest(ICON_SEL);
  if (!host || host.matches('.skill')) return null;
  const walk = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  let t = walk.nextNode();
  while (t && !t.nodeValue.trim()) t = walk.nextNode();
  return t === n ? host : null;
}
function iconizeText(n) {
  const v = n.nodeValue;
  if (!v || !n.parentElement || n.parentElement.closest(ICON_SKIP)) return;
  ICON_RE.lastIndex = 0;
  if (!ICON_RE.test(v)) return;
  const lead = iconLeadHost(n) && /^\s*$/.test(v.slice(0, v.search(ICON_RE)));
  const frag = document.createDocumentFragment();
  let last = 0, first = true;
  ICON_RE.lastIndex = 0;
  for (const m of v.matchAll(ICON_RE)) {
    let before = v.slice(last, m.index);
    if (before) frag.appendChild(document.createTextNode(before));
    const i = document.createElement('i');
    i.className = 'ic ic-' + ICON_OF[m[1]] + (first && lead ? '' : ' in');
    frag.appendChild(i);
    last = m.index + m[0].length;
    if (first && lead && v[last] === ' ') last++;
    first = false;
  }
  if (last < v.length) frag.appendChild(document.createTextNode(v.slice(last)));
  const wrap = document.createElement('span');
  wrap.className = lead ? 'ic-line' : 'ic-txt';
  wrap.appendChild(frag);
  n.parentNode.replaceChild(wrap, n);
}
function iconize(root) {
  if (!root) return;
  if (root.nodeType === 3) { iconizeText(root); return; }
  if (root.nodeType !== 1 || root.closest(ICON_SKIP)) return;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const list = [];
  for (let n = walk.nextNode(); n; n = walk.nextNode()) list.push(n);
  list.forEach(iconizeText);
}
function startIconize() {
  iconize(document.body);
  new MutationObserver((list) => {
    list.forEach((mu) => mu.addedNodes.forEach((nd) => { if (nd.isConnected) iconize(nd); }));
  }).observe(document.body, { childList: true, subtree: true });
}
