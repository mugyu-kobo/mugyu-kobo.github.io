'use strict';
const COLS = 6, ROWS = 7, CS = 60, BW = COLS * CS, BH = ROWS * CS;
const ABORT = { aborted: true };
const isBomb = (c) => !!c && (c.id === 'fish' || c.id === 'rainbow');
const isPiece = (c) => !!c && PIECE_BY_ID[c.id] !== undefined;
const DIRS8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const DIRS4 = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const B = {
  ready: false, active: false, paused: false, looping: false,
  token: 0, phase: 'idle', ended: false, last: 0, time: 0, sc: 1,
  waits: [], shots: [], beams: [], parts: [], ghosts: [], confetti: [],
  board: [], trace: [], tap: null, mix: null, group: null, ptr: null, lastPt: null,
  stage: null, idx: 0, hard: false, wave: 1, colors: [],
  enemy: null, player: { hp: 1, max: 1 }, gauge: [0, 0, 0],
  team: null, atk: 1, fishMul: 1, paid: 0,
  stats: { turns: 0, maxChain: 0, bombs: 0, fish: 0, kills: 0, skills: 0 },
  memo: {},
};
B.wait = (sec) => new Promise((res) => { B.waits.push({ t: sec, res }); });
B.waitFor = (cond, max) => new Promise((res) => { B.waits.push({ cond, t: max || 3, res }); });
async function W(sec) { const tk = B.token; await B.wait(sec); if (tk !== B.token) throw ABORT; }
async function WF(cond, max) { const tk = B.token; await B.waitFor(cond, max); if (tk !== B.token) throw ABORT; }
B.flushWaits = () => {
  const list = B.waits.splice(0, B.waits.length);
  list.forEach((w) => w.res());
  B.shots.splice(0, B.shots.length).forEach((s) => s.res && s.res());
  B.beams.splice(0, B.beams.length).forEach((s) => s.res && s.res());
};
B.init = function () {
  if (B.ready) return;
  B.ready = true;
  B.screen = $('#screen-battle');
  B.cvs = $('#board'); B.g = B.cvs.getContext('2d');
  B.fxCvs = $('#fx'); B.fg = B.fxCvs.getContext('2d');
  B.enemyEl = $('#btEnemy');
  $('#btShieldSpr').innerHTML = spr('fx', 'bossShield', '');
  const cv = B.cvs;
  const local = (e) => {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * BW, y: (e.clientY - r.top) / r.height * BH };
  };
  cv.addEventListener('pointerdown', (e) => {
    SFX.unlock(); Bgm.kick();
    hideGimmickTip();
    if (B.phase !== 'control' || B.paused || B.ended || B.ptr !== null) return;
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
    B.ptr = e.pointerId;
    const p = local(e);
    B.lastPt = p;
    onDown(p);
  });
  cv.addEventListener('pointermove', (e) => {
    if (B.ptr !== e.pointerId) return;
    e.preventDefault();
    const p = local(e);
    onMove(p);
    B.lastPt = p;
  });
  const up = (e) => {
    if (B.ptr !== e.pointerId) return;
    B.ptr = null;
    onUp(local(e), e.type === 'pointercancel');
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  window.addEventListener('resize', () => { if (B.active) fitAll(); });
  if (window.ResizeObserver) new ResizeObserver(() => { if (B.active) fitAll(); }).observe($('#boardWrap'));
  document.addEventListener('visibilitychange', () => { if (document.hidden && B.active && !B.ended && !B.paused) B.pause(); });
  $('#btSkills').addEventListener('click', (e) => {
    const b = e.target.closest('[data-skill]');
    if (b) B.askSkill(Number(b.dataset.skill));
  });
};
function fitAll() {
  const wrap = $('#boardWrap');
  const fs = parseFloat(getComputedStyle(B.screen).fontSize) || 16;
  const pad = fs * 0.5 + fs * 0.45;
  const aw = parseFloat(getComputedStyle($('#app')).getPropertyValue('--aw')) || wrap.clientWidth;
  const w = Math.min(wrap.clientWidth, aw) - pad, h = wrap.clientHeight - pad;
  const cssW = Math.max(60, Math.floor(Math.min(w, h * COLS / ROWS)));
  const cssH = Math.floor(cssW * ROWS / COLS);
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  B.cvs.style.width = cssW + 'px'; B.cvs.style.height = cssH + 'px';
  B.cvs.width = Math.round(cssW * dpr); B.cvs.height = Math.round(cssH * dpr);
  B.sc = B.cvs.width / BW;
  const sr = B.screen.getBoundingClientRect();
  B.fxCvs.style.width = sr.width + 'px'; B.fxCvs.style.height = sr.height + 'px';
  B.fxCvs.width = Math.round(sr.width * dpr); B.fxCvs.height = Math.round(sr.height * dpr);
  B.fdpr = dpr;
}
function cellScreen(r, c, fall) {
  const b = B.cvs.getBoundingClientRect(), s = B.screen.getBoundingClientRect(), k = b.width / BW;
  return { x: b.left - s.left + (c + 0.5) * CS * k, y: b.top - s.top + (r - (fall || 0) + 0.5) * CS * k };
}
function enemyScreen() {
  const e = $('#btEnemy .spr').getBoundingClientRect(), s = B.screen.getBoundingClientRect();
  return { x: e.left - s.left + e.width / 2, y: e.top - s.top + e.height * 0.5 };
}
function elScreen(el, fx, fy) {
  const e = el.getBoundingClientRect(), s = B.screen.getBoundingClientRect();
  return { x: e.left - s.left + e.width * (fx === undefined ? 0.5 : fx), y: e.top - s.top + e.height * (fy === undefined ? 0.5 : fy) };
}
B.start = function (idx, hard, opt) {
  B.init();
  B.opt = opt || null;
  B.mode = (opt && opt.mode) || 'story';
  B.mod = B.mode === 'daily' ? opt.mod : null;
  if (B.mode === 'tower') { idx = 0; hard = false; }
  B.token++; B.flushWaits();
  $('#cutin').classList.remove('show'); $('#bossIntro').classList.remove('show');
  const stage = STAGES[idx], ts = S.teamStats();
  B.stage = stage; B.idx = idx; B.hard = !!hard; B.diffIdx = idx;
  if (B.mode === 'story' && B.hard) B.diffIdx = Math.max(idx, hardSyncIdx(S.teamLevel()));
  B.team = S.team(); B.lead = LEADER[B.team.leader] || {};
  const L = B.lead;
  B.atk = ts.atk * (L.atk || 1); B.fishMul = ts.fishMul * ((B.mod && B.mod.fishMul) || 1) * (L.fish || 1); B.paid = 0;
  B.weakMul = ((B.mod && B.mod.weakMul) || WEAK_MUL) + (L.weakAdd || 0);
  B.floor = 1; B.towerGems = 0; B.towerMata = 0; B.towerNewBest = false;
  const run = B.mode === 'tower' && opt && opt.resume ? S.towerRun() : null;
  B.ev = B.mode === 'event' ? opt.ev : null;
  B.evStage = B.ev ? (opt.stage || null) : null;
  B.adContinued = false;
  const maxHp = Math.round(ts.hp * (L.hp || 1));
  B.player = { hp: maxHp, max: maxHp };
  B.rule = B.mode === 'story' ? stage.rule : null;
  B.turnLimit = B.rule === 'turns' ? stage.turnLimit : 0;
  B.gimmick = B.mode === 'story' || B.mode === 'daily' ? stage.gimmick : null;
  if (B.rule === 'halfHp') B.player.hp = Math.round(maxHp / 2);
  B.kit = [B.team.leader, B.team.a, B.team.b].map((id) => CAT_BY_ID[id]);
  B.gauge = [LEADER_START_GAUGE, L.startGauge || 0, L.startGauge || 0];
  B.tut = B.mode === 'story' && idx === 0 && !hard && ((opt && opt.tut) || (!Store.get(KEY.tut, 0) && !(S.starOf(0, false) > 0))) ? { step: 1, ev: null, path: null, t0: 0 } : null;
  tutUI();
  B.barrier = 0; B.fever = 0; B.atkTurns = 0; B.guard = 0; B.weaken = 0; B.inSkill = false; B.moonUsed = false; B.revive = false; B.reviveUsed = false; B.coinUsed = false; B.skillLock = false; B.mix = null; B.trace = []; B.tap = null; B.ptr = null;
  B.stats = { turns: 0, maxChain: 0, bombs: 0, fish: 0, kills: 0, skills: 0, fevers: 0, ids: {} };
  if (run) {
    B.floor = run.floor; B.diffIdx = (B.floor - 1) * TOWER_IDX_PER_FLOOR;
    B.towerGems = run.gems | 0; B.towerMata = run.mata | 0; B.towerNewBest = !!run.newBest;
    B.paid = run.paid | 0; B.stats.fish = run.statsFish | 0;
    B.player.hp = Math.max(1, Math.round(B.player.max * Math.min(1, run.hp || 1)));
    if (Array.isArray(run.gauge)) B.gauge = run.gauge.slice(0, 3).map((g) => Math.min(100, g | 0));
  }
  B.chal = B.mode === 'story' ? challengeOf(idx) : null;
  B.colors = PIECE_IDS.slice(0, B.mode === 'tower' ? 5 : Math.min(stage.colors, (B.mod && B.mod.colors) || 9));
  B.ruleColor = B.rule === 'color' ? pick(B.colors) : null;
  B.wave = 1; B.ended = false; B.paused = false;
  B.parts = []; B.ghosts = []; B.confetti = [];
  B.board = [];
  for (let r = 0; r < ROWS; r++) B.board.push(new Array(COLS).fill(null));
  B.phase = 'intro'; B.memo = {};
  if (run) B.stage = STAGES[((Math.floor((B.floor - 1) / TOWER_BOSS_EVERY)) % WORLDS.length) * STAGES_PER_WORLD];
  const wd = WORLDS[B.stage.world], bg = B.ev ? B.ev.bg : wd.bg;
  B.screen.style.setProperty('--bg1', bg[0]); B.screen.style.setProperty('--bg2', bg[1]);
  B.screen.style.setProperty('--bgimg', B.ev ? (B.ev.img ? `url(${B.ev.img})` : 'none') : `url(${wd.img})`);
  B.screen.classList.toggle('snowy', !!(B.ev && B.ev.snow));
  B.hurtUntil = 0;
  buildSkillButtons();
  Track.ev('stage_start', { mode: B.mode, stage: B.mode === 'story' ? stage.label + (B.hard ? 'H' : '') : B.mode });
  B.active = true;
  fitAll();
  setupWave();
  renderHud(true);
  if (!B.looping) { B.looping = true; B.last = performance.now(); requestAnimationFrame(loop); }
  (async () => {
    try {
      if (B.mode === 'event') banner(B.ev.emoji + ' ' + B.ev.stageName, B.ev.item.emoji + B.ev.item.name + tr('を集めよう！'));
      else if (B.mode === 'daily') banner(tr('今日のデイリー'), B.mod.name + tr('：') + B.mod.desc);
      else if (B.mode === 'tower') banner(run ? tr`むぎゅタワー ${B.floor}F` : tr('むぎゅタワー 1F'), run ? tr('つづきから！') : tr('自己ベスト ') + S.towerBest() + 'F');
      else banner('STAGE ' + stage.label, B.rule ? RULE_INFO[B.rule].icon + ' ' + ruleText() : stage.name + (B.hard ? tr('（ハード）') : ''));
      fillBoard();
      await WF(settled, 3);
      seedCans();
      if (B.gimmick && stage.gimmickN) {
        seedGimmicks(stage.gimmickN);
        const gi = GIMMICK_INFO[B.gimmick];
        toast(gi.icon + ' ' + gi.name + tr('：') + gi.desc, 2600);
      }
      streakBuff();
      ensureLink();
      if (B.hard && B.diffIdx > B.idx + 0.5) setTimeout(() => { if (B.active && !B.ended) toast(tr('⚔ ハード：敵がチームのレベルに合わせて強くなっているよ！'), 2400); }, B.gimmick ? 5500 : 3000);
      if (!B.tut && B.lead.name) setTimeout(() => { if (B.active && !B.ended) toast(tr`👑 リーダー特性「${B.lead.name}」${B.lead.desc}`, 2200); }, 900);
      await W(0.7);
      if (B.chal && !B.tut) { const done = S.chalDone(B.idx, B.hard), ch = B.chal; setTimeout(() => { if (B.active && !B.ended && B.chal === ch) toast(tr`🎯 チャレンジ：${ch.text}${done ? tr('（達成ずみ）') : tr`　💎${Math.round(CHALLENGE_GEMS * (B.hard ? 1.5 : 1))}`}`, 2600); }, B.gimmick ? 2700 : 200); }
      if (B.tut) tutAdvance(true);
      B.phase = 'control';
    } catch (e) { if (e !== ABORT) console.error(e); }
  })();
};
B.abort = function () {
  B.token++; B.flushWaits();
  B.active = false; B.phase = 'idle'; B.paused = false;
  $('#cutin').classList.remove('show'); $('#bossIntro').classList.remove('show');
};
B.pause = function () { if (!B.active || B.ended) return; B.paused = true; refreshSound(); UI.modal('pause', true); };
B.resume = function () { B.paused = false; UI.modal('pause', false); };
B.restart = function () {
  UI.modal('pause', false); UI.modal('result', false);
  if (B.mode === 'tower') { S.clearTowerRun(); B.start(B.idx, B.hard, Object.assign({}, B.opt, { resume: false })); return; }
  B.start(B.idx, B.hard, B.opt);
};
B.isGuardFloor = function () { return B.mode === 'tower' && !!SHEETS.towerBosses && B.floor % TOWER_GUARD_EVERY === 0; };
function towerBossDef() {
  if (B.isGuardFloor()) {
    const list = SHEETS.towerBosses2 ? TOWER_GUARDS : TOWER_GUARDS.filter((g) => !g.sheet);
    return Object.assign({ kind: 'boss', sheet: 'towerBosses', guard: true }, list[(B.floor / TOWER_GUARD_EVERY - 1) % list.length]);
  }
  const n = SHEETS.towerBosses ? (B.floor - TOWER_BOSS_EVERY) / TOWER_GUARD_EVERY : B.floor / TOWER_BOSS_EVERY - 1;
  return Object.assign({ kind: 'boss', sheet: 'bosses' }, BOSSES[n % BOSSES.length]);
}
B.isBossWave = function () { return B.mode === 'tower' ? B.floor % TOWER_BOSS_EVERY === 0 : B.wave === 3; };
function bossEase(kind) {
  if (B.evStage && B.evStage.ease) return kind === 'hp' ? EVENT_BOSS_HP : EVENT_BOSS_ATK;
  if (B.mode !== 'story' || B.hard) return 1;
  if (B.idx < 10) return kind === 'hp' ? FIRST_WORLD_BOSS_HP : FIRST_WORLD_BOSS_ATK;
  return kind === 'hp' ? NORMAL_BOSS_HP : NORMAL_BOSS_ATK;
}
function setupWave() {
  const w = B.wave, boss = B.isBossWave(), tower = B.mode === 'tower';
  Bgm.play(boss ? 'boss' : 'battle');
  B.skillLock = false;
  const idx = tower ? Math.floor(B.diffIdx) : B.hard ? B.diffIdx : B.idx;
  let hp;
  if (tower) hp = Math.round(enemyHpBase(B.diffIdx, false) * (boss ? (B.isGuardFloor() ? TOWER_GUARD_HP : TOWER_BOSS_HP) : TOWER_HP) / 10) * 10;
  else hp = Math.round(enemyHpBase(idx, B.hard) * WAVE_HP[Math.min(w, 3) - 1] * ((B.mod && B.mod.hpMul) || 1)
    * (B.rule ? RULE_HP_EASE : 1) * (B.gimmick ? GIMMICK_HP_EASE : 1) * (boss && B.stage.no === 10 && !tower ? BOSS2_HP : 1) * (boss && !tower ? bossEase('hp') : 1) / 10) * 10;
  if (B.evStage && B.evStage.hpMul) hp = Math.round(hp * B.evStage.hpMul / 10) * 10;
  let def;
  const castList = B.ev && ((B.evStage && B.evStage.cast) || B.ev.cast);
  const cast = castList && castList[Math.min(w, 3) - 1];
  if (cast) {
    const isBossArt = /^boss/.test(cast.sheet);
    const pool = isBossArt ? BOSSES : ALL_ENEMIES;
    const base = pool.find((e) => e.id === cast.id) || { id: cast.id, name: cast.name || '' };
    def = Object.assign({ kind: boss ? 'boss' : 'enemy', sheet: cast.sheet }, base, { sheet: cast.sheet }, boss && !isBossArt ? { mid: true, name: tr('でっかい') + base.name } : {});
    if (boss && B.evStage && B.evStage.bossName) def.name = B.evStage.bossName;
    if (boss && B.evStage && B.evStage.bossHp) hp = Math.round(hp * B.evStage.bossHp / 10) * 10;
  } else if (boss && tower) def = towerBossDef();
  else if (boss && B.stage.bossStage) {
    const bd = BOSSES[B.stage.world % 6];
    def = Object.assign({ kind: 'boss', sheet: 'bosses' }, bd, { name: (B.stage.no === 10 ? tr('真・') : '') + bd.name });
  } else if (boss) {
    const ed = stageEnemy(B.stage, 3);
    def = Object.assign({ kind: 'boss', sheet: 'enemies', mid: true }, ed, { name: tr('でっかい') + ed.name });
  } else {
    const ed = tower ? ALL_ENEMIES[(B.floor * 11) % ALL_ENEMIES.length] : stageEnemy(B.stage, w);
    def = Object.assign({ kind: 'enemy', sheet: 'enemies' }, ed);
  }
  const weak = pick(B.colors);
  let shield = null;
  const allShield = (B.mode === 'story' && B.hard) || (tower && B.floor >= TOWER_SHIELD_FROM);
  if (boss || allShield) {
    const base = !boss ? SHIELD_NEED_SMALL : B.mode === 'story' && !B.hard ? SHIELD_NEED_NORMAL : SHIELD_NEED;
    shield = { color: pick(B.colors.filter((c) => c !== weak)), need: Math.max(2, base - ((B.lead && B.lead.shieldLess) || 0)) };
  }
  const tm = tower ? (B.floor === 1 ? 3 : 2) : [3, 2, 2][w - 1];
  B.enemy = { def, hp, max: hp, turnsMax: tm, turnsLeft: tm, weak, shield, shieldGot: 0, stun: 0 };
  const el = B.enemyEl;
  el.classList.remove('dead', 'hit', 'lunge', 'enter');
  el.classList.toggle('boss', boss);
  el.classList.remove('hurting');
  el.innerHTML = spr(def.sheet, def.id, 'en-normal') + (SHEETS[def.sheet + 'Hurt'] ? spr(def.sheet + 'Hurt', def.id, 'en-hurt') : '');
  void el.offsetWidth;
  el.classList.add('enter');
  B.memo = {};
}
function seedCans() {
  const k = randInt(2, 3) - countOf('can');
  if (k <= 0) return;
  const cand = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (isPiece(B.board[r][c]) && !B.board[r][c].sleep) cand.push([r, c]);
  shuffleArr(cand).slice(0, k).forEach(([r, c]) => { B.board[r][c] = newCell('can'); B.board[r][c].spawn = 1; });
}
function streakBuff() {
  const st = S.streak();
  if (st < 2) return;
  const cand = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (isPiece(B.board[r][c]) && !B.board[r][c].sleep) cand.push([r, c]);
  shuffleArr(cand);
  const list = ['fish'];
  if (st >= 3) list.push('rainbow');
  if (st >= 5) list.push('fish');
  list.forEach((id) => { const p = cand.pop(); if (p) { B.board[p[0]][p[1]] = newCell(id); B.board[p[0]][p[1]].spawn = 1; } });
  toast('🔥' + st + tr('連勝ボーナス！ボムがスタート盤面に出現'), 2200);
}
function newCell(id) { return { id, fall: 0, v: 0, bounce: 0, spawn: 0, sleep: false }; }
function randColor() { return pick(B.colors); }
function settled() {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const x = B.board[r][c]; if (x && x.fall > 0) return false; }
  return true;
}
function fillBoard() {
  let n = 0;
  for (let c = 0; c < COLS; c++) {
    let w = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      const cell = B.board[r][c];
      if (!cell) continue;
      if (r !== w) { B.board[w][c] = cell; B.board[r][c] = null; cell.fall += w - r; if (!cell.v) cell.v = 2; n++; }
      w--;
    }
    for (let r = w; r >= 0; r--) {
      const cell = newCell(randColor());
      cell.fall = w + 1; cell.v = 2;
      B.board[r][c] = cell; n++;
    }
  }
  return n;
}
function holes() {
  let n = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!B.board[r][c]) n++;
  return n;
}
function hasLink() {
  const seen = new Set();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = B.board[r][c];
      if (!isPiece(cell) || cell.sleep || seen.has(r * COLS + c)) continue;
      let count = 0; const stack = [[r, c]]; seen.add(r * COLS + c);
      while (stack.length) {
        const [cr, cc] = stack.pop(); count++;
        for (const [dr, dc] of DIRS8) {
          const nr = cr + dr, nc = cc + dc;
          if (nr < 0 || nc < 0 || nr >= ROWS || nc >= COLS || seen.has(nr * COLS + nc)) continue;
          const o = B.board[nr][nc];
          if (isPiece(o) && !o.sleep && o.id === cell.id) { seen.add(nr * COLS + nc); stack.push([nr, nc]); }
        }
      }
      if (count >= 3) return true;
    }
  }
  return false;
}
function ensureLink() {
  if (hasLink()) return;
  const spots = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (isPiece(B.board[r][c]) && !B.board[r][c].sleep) spots.push([r, c]);
  for (let t = 0; t < 40 && spots.length >= 3; t++) {
    const ids = shuffleArr(spots.map(([r, c]) => B.board[r][c].id));
    spots.forEach(([r, c], i) => { B.board[r][c].id = ids[i]; });
    if (hasLink()) { spots.forEach(([r, c]) => { B.board[r][c].bounce = 1; }); toast(tr('🔀 つながらないのでシャッフル！'), 1500); return; }
  }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (B.board[r][c]) B.board[r][c].sleep = false;
  const all = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (isPiece(B.board[r][c])) all.push([r, c]);
  if (all.length >= 3) { const id = B.board[all[0][0]][all[0][1]].id; all.slice(0, 3).forEach(([r, c]) => { B.board[r][c].id = id; }); }
}
function countOf(id) {
  let n = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (B.board[r][c] && B.board[r][c].id === id) n++;
  return n;
}
function removeCell(r, c, withFx) {
  const cell = B.board[r][c];
  if (!cell) return null;
  const x = (c + 0.5) * CS, y = (r - cell.fall + 0.5) * CS;
  B.ghosts.push({ id: cell.id, x, y, t: 0 });
  B.board[r][c] = null;
  if (withFx) {
    const p = cellScreen(r, c, cell.fall);
    const col = PIECE_BY_ID[cell.id] ? PIECE_BY_ID[cell.id].color : '#ffd36a';
    burst(p.x, p.y, col, 6, 150);
  }
  return cell;
}
function cellHit(x, y) {
  const c = Math.floor(x / CS), r = Math.floor(y / CS);
  if (r < 0 || c < 0 || r >= ROWS || c >= COLS) return null;
  const dx = x - (c + 0.5) * CS, dy = y - (r + 0.5) * CS;
  if (Math.hypot(dx, dy) > CS * 0.5) return null;
  return { r, c };
}
function inGroup(cell) { return isPiece(cell) && !cell.sleep && B.group.indexOf(cell.id) >= 0; }
function onDown(p) {
  const h = cellHit(p.x, p.y) || (() => { const c = Math.floor(p.x / CS), r = Math.floor(p.y / CS); return r >= 0 && c >= 0 && r < ROWS && c < COLS ? { r, c } : null; })();
  if (!h) return;
  const cell = B.board[h.r][h.c];
  if (!cell || cell.fall > 0.2) return;
  if (isBomb(cell)) { B.tap = { r: h.r, c: h.c, x: p.x, y: p.y, moved: false }; return; }
  if (!isPiece(cell) || cell.sleep) { SFX.tone(200, 0.08, 'square', 0.03); showGimmickTip(cell, h.r, h.c); return; }
  B.group = B.mix && B.mix.indexOf(cell.id) >= 0 ? B.mix.slice() : [cell.id];
  B.trace = [{ r: h.r, c: h.c }];
  SFX.note(0);
}
function gimmickKind(cell) {
  if (!cell) return null;
  if (isPiece(cell)) return cell.sleep ? (cell.foam ? 'foam' : 'sleep') : null;
  return GIMMICK_TIP[cell.id] ? cell.id : null;
}
function hideGimmickTip() { const el = B.screen && B.screen.querySelector('.gm-tip'); if (el) el.remove(); clearTimeout(B.tipTimer); }
function showGimmickTip(cell, r, c) {
  const k = gimmickKind(cell);
  if (!k || !S.gimmickTip()) return;
  hideGimmickTip();
  const t = GIMMICK_TIP[k];
  let extra = '';
  if (k === 'timer' && cell.count > 0) extra = tr`あと${cell.count}ターンで爆発！`;
  if (k === 'cream') extra = tr`あと${cell.hp || 2}回でこわれる`;
  const el = document.createElement('div');
  el.className = 'gm-tip';
  el.innerHTML = `${t.spr && Assets.img.gimmicks ? spr('gimmicks', t.spr, 'gm-ic') : ''}<div><b>${esc(t.name)}</b><p>${esc(t.desc)}</p>${extra ? `<em>${esc(extra)}</em>` : ''}</div>`;
  B.screen.appendChild(el);
  const sp = cellScreen(r, c), sw = B.screen.clientWidth, w = el.offsetWidth, h = el.offsetHeight;
  const cell1 = CS * (B.cvs.getBoundingClientRect().width / BW);
  const x = Math.max(8, Math.min(sw - w - 8, sp.x - w / 2));
  const above = sp.y - cell1 * 0.6 - h;
  el.style.left = x + 'px';
  el.style.top = (above > 8 ? above : sp.y + cell1 * 0.6) + 'px';
  el.classList.add('show');
  B.tipTimer = setTimeout(hideGimmickTip, 2800);
}
function extendTrace(r, c) {
  const t = B.trace, last = t[t.length - 1];
  if (last.r === r && last.c === c) return;
  if (t.length >= 2 && t[t.length - 2].r === r && t[t.length - 2].c === c) { t.pop(); SFX.undo(t.length - 1); if (t.length < feverN()) B.screen.classList.remove('fever-ready'); return; }
  if (t.some((q) => q.r === r && q.c === c)) return;
  if (Math.max(Math.abs(last.r - r), Math.abs(last.c - c)) !== 1) return;
  const cell = B.board[r][c];
  if (!inGroup(cell) || cell.fall > 0.2) return;
  t.push({ r, c });
  SFX.note(t.length - 1);
  if (t.length === 3 || t.length === 5 || t.length === 7) Native.haptic('light');
  if (t.length === feverN()) { Native.haptic('heavy'); SFX.make(); const sp = cellScreen(r, c); popAt('FEVER!', sp.x, sp.y - 30, 'chain fever'); B.screen.classList.add('fever-ready'); }
}
function onMove(p) {
  if (B.tap) {
    if (Math.hypot(p.x - B.tap.x, p.y - B.tap.y) > CS * 0.6) B.tap.moved = true;
    return;
  }
  if (!B.trace.length) return;
  const a = B.lastPt || p;
  const steps = Math.max(1, Math.ceil(Math.hypot(p.x - a.x, p.y - a.y) / (CS * 0.2)));
  for (let i = 1; i <= steps; i++) {
    const x = lerp(a.x, p.x, i / steps), y = lerp(a.y, p.y, i / steps);
    const h = cellHit(x, y);
    if (h) extendTrace(h.r, h.c);
  }
}
function onUp(p, cancelled) {
  if (B.tap) {
    const tap = B.tap; B.tap = null;
    if (!tap.moved && !cancelled) B.act(() => tapBomb(tap.r, tap.c));
    return;
  }
  const t = B.trace;
  B.trace = [];
  B.screen.classList.remove('fever-ready');
  if (!t.length || cancelled) return;
  if (t.length >= 3) B.act(() => strokeClear(t));
  else SFX.tone(220, 0.1, 'triangle', 0.04);
}
B.act = async function (fn) {
  if (B.phase !== 'control' || B.ended || B.paused) return;
  B.phase = 'busy';
  const tk = B.token;
  try { await fn(); }
  catch (e) {
    if (e === ABORT) return;
    console.error(e);
    if (tk === B.token && !B.ended) { try { fillBoard(); B.phase = 'control'; } catch (e2) { /* noop */ } }
  }
};
function neighbours4(cells) {
  const out = [], seen = new Set();
  cells.forEach((p) => DIRS4.forEach(([dr, dc]) => {
    const r = p.r + dr, c = p.c + dc;
    if (r < 0 || c < 0 || r >= ROWS || c >= COLS) return;
    if (cells.some((q) => q.r === r && q.c === c)) return;
    const k = r * COLS + c;
    if (seen.has(k)) return;
    seen.add(k); out.push({ r, c });
  }));
  return out;
}
function addGauge(v) { v *= (B.lead && B.lead.gauge) || 1; B.gauge = B.gauge.map((g) => Math.min(100, g + v)); }
function colorDamage(counts, n) {
  const e = B.enemy; let raw = 0, weak = false, reduced = false;
  const breaking = !!(e && e.shield && e.shieldGot + ((counts && counts[e.shield.color]) || 0) >= e.shield.need);
  Object.keys(counts).forEach((id) => {
    let per = PER_CAT * B.atk * (1 + COLOR_ATK_BONUS * B.kit.filter((k) => k.color === id).length);
    if (B.lead.color === id) per *= B.lead.colorMul;
    if (id === e.weak) { per *= B.weakMul; weak = true; }
    if (B.ruleColor && id !== B.ruleColor) { per *= RULE_COLOR_OTHER; reduced = true; }
    if (e.shield && !breaking && id !== e.shield.color) { per *= SHIELD_WRONG; reduced = true; }
    raw += per * counts[id];
  });
  raw *= (1 + (0.12 + (B.lead.chain || 0)) * (Math.min(n, CHAIN_CAP) - 3)) * atkMul();
  return { raw, weak, reduced };
}
function feverN() { return (B.lead && B.lead.feverAt) || FEVER_N; }
function atkMul() { return (B.atkTurns > 0 ? 2 : 1) * (B.fever > 0 ? FEVER_ATK * ((B.lead && B.lead.feverAtk) || 1) : 1) * (B.lead && B.lead.pinch && B.player.hp <= B.player.max / 2 ? B.lead.pinch : 1); }
function colorGauge(counts, per) {
  B.kit.forEach((k, i) => {
    const n = counts[k.color] || 0;
    if (n) B.gauge[i] = Math.min(100, B.gauge[i] + n * per * (COLOR_GAUGE_MUL - 1) * ((B.lead && B.lead.gauge) || 1));
  });
}
function spendTurn() {
  B.stats.turns++;
  B.skillLock = false;
  if (B.atkTurns > 0) B.atkTurns--;
  if (B.fever > 0) { B.fever--; if (!B.fever) B.screen.classList.remove('fever'); }
  if (B.lead && B.lead.regen && B.player.hp > 0 && B.player.hp < B.player.max) {
    const h = Math.min(B.player.max - B.player.hp, Math.round(B.player.max * B.lead.regen));
    B.player.hp += h;
    const hp = elScreen($('#btHpBar'), 0.5, 0.2); popAt('+' + h, hp.x, hp.y - 6, 'heal');
  }
}
function hurtPlayer(dmg) {
  if (B.guard > 0) dmg = Math.round(dmg / 2);
  if (B.lead && B.lead.guard) dmg = Math.round(dmg * (1 - B.lead.guard));
  B.player.hp = Math.max(0, B.player.hp - dmg);
  if (B.player.hp <= 0 && B.revive) {
    B.revive = false;
    B.player.hp = Math.round(B.player.max * 0.3);
    setTimeout(() => { banner(tr('てんしのはね！'), tr('HP30%で復活！'), 'gold'); SFX.heal(); }, 350);
  }
  return dmg;
}
async function strokeClear(cells) {
  const n = cells.length, last = cells[n - 1];
  if (B.tut) B.tut.ev = { kind: 'stroke', n };
  cells.forEach((p) => { const o = B.board[p.r][p.c]; if (o && isPiece(o)) B.stats.ids[o.id] = 1; });
  B.stats.maxChain = Math.max(B.stats.maxChain, n);
  if (n >= 5) Quest.note('chain5', 1);
  const counts = {};
  cells.forEach((p) => { const cell = B.board[p.r][p.c]; counts[cell.id] = (counts[cell.id] || 0) + 1; });
  const from = cellScreen(last.r, last.c);
  const nb = neighbours4(cells);
  cells.forEach((p) => removeCell(p.r, p.c, true));
  SFX.pop(n); Native.haptic(n >= 5 ? 'heavy' : 'light');
  const queue = []; let extraFish = 0;
  nb.forEach((p) => {
    const cell = B.board[p.r][p.c];
    if (!cell) return;
    const sp = cellScreen(p.r, p.c);
    if (cell.id === 'cuke') { removeCell(p.r, p.c, true); extraFish += 2; popAt(tr('パリン！'), sp.x, sp.y, 'small'); }
    else if (cell.id === 'grass') { removeCell(p.r, p.c, true); extraFish += 1; popAt(tr('かれた！'), sp.x, sp.y, 'small'); }
    else if (cell.id === 'timer') { removeCell(p.r, p.c, true); extraFish += 3; popAt(tr('解除！'), sp.x, sp.y, 'small'); SFX.coin(); }
    else if (cell.id === 'cream') {
      cell.hp = (cell.hp || 2) - 1; cell.bounce = 1;
      if (cell.hp <= 0) { removeCell(p.r, p.c, true); extraFish += 3; popAt(tr('こわれた！'), sp.x, sp.y, 'small'); }
      else popAt(tr('ヒビ！'), sp.x, sp.y, 'small');
    }
    else if (cell.id === 'can') {
      removeCell(p.r, p.c, true); extraFish += CAN_FISH; addGauge(CAN_GAUGE); SFX.coin();
      popAt('🐟+' + CAN_FISH, sp.x, sp.y, 'fish'); popAt('⚡+' + CAN_GAUGE + '%', sp.x, sp.y + 22, 'gauge');
    } else if (isBomb(cell)) queue.push(cell);
    else if (isPiece(cell) && cell.sleep) { const f = cell.foam; cell.sleep = false; cell.foam = false; cell.bounce = 1; burst(sp.x, sp.y, f ? '#d8f2ff' : '#a8c8ff', 8, 120); popAt(f ? tr('パチン！') : tr('起きた！'), sp.x, sp.y, 'small'); }
  });
  B.stats.fish += n + extraFish;
  addGauge(n * GAUGE_PER_CAT);
  colorGauge(counts, GAUGE_PER_CAT);
  if (n >= (B.lead.rainbowAt || 7)) placeBomb(last, 'rainbow'); else if (n >= (B.lead.fishAt || 5)) placeBomb(last, 'fish');
  const fever = n >= feverN();
  if (n >= 4 && !fever) popAt(n + tr('匹チェイン！'), from.x, from.y - 30, n >= 7 ? 'chain big' : 'chain');
  if (fever) startFever(n);
  fillBoard();
  const dm = colorDamage(counts, n);
  if (fever) dm.raw *= FEVER_DMG;
  const to = enemyScreen();
  await W(0.05);
  SFX[n >= 5 ? 'mega' : 'shot']();
  await shoot(from, to, { mega: n >= 5, dur: n >= 5 ? 0.42 : 0.3 });
  hitEnemy(dm.raw, counts, { weak: dm.weak, reduced: dm.reduced, mega: n >= 5 });
  await W(0.18);
  for (const q of queue) await detonate(q, BOMB_CHAIN_MUL);
  B.mix = null;
  spendTurn();
  await afterAction(true);
}
function startFever(n) {
  B.fever = FEVER_TURNS + 1;
  B.stats.fevers++;
  B.stats.fish += 20;
  B.screen.classList.remove('fever-ready');
  B.screen.classList.remove('fever'); void B.screen.offsetWidth; B.screen.classList.add('fever');
  feverCutin(n);
  confetti(); shake('big'); SFX.mega(); SFX.skill(); Native.haptic('success');
}
const FEVER_LOGO = { ok: false };
{ const im = new Image(); im.onload = () => { FEVER_LOGO.ok = true; }; im.src = 'fever_logo.webp'; }
function feverCutin(n) {
  const el = $('#feverFx');
  const cols = ['#ff6b8a', '#ffb43a', '#ffe24a', '#5fd07a', '#4fb3ff', '#b47bff', '#ff6b8a'];
  const logo = FEVER_LOGO.ok ? '<img class="fv-img" src="fever_logo.webp" alt="FEVER!!">'
    : `<div class="fv-word puffy">${[...'FEVER!!'].map((ch, k) => `<span style="--c:${cols[k]};--d:${(0.12 + k * 0.06).toFixed(2)}s">${ch}</span>`).join('')}</div>`;
  el.innerHTML = `<div class="fv-rays"></div><div class="fv-band"><div class="fv-cat">${faceSpr(B.team.leader, 'joy', '')}</div></div>
    <div class="fv-logo">${logo}</div><div class="fv-sub">${esc(tr`${n}匹つなげた！ 2ターン攻撃アップ`)}</div>`;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(feverCutin.t); feverCutin.t = setTimeout(() => el.classList.remove('show'), 1400);
}
function placeBomb(p, kind) {
  const cell = newCell(kind); cell.spawn = 1;
  B.board[p.r][p.c] = cell;
  SFX.make();
  const sp = cellScreen(p.r, p.c);
  burst(sp.x, sp.y, kind === 'fish' ? '#ffd34a' : '#ff9bd5', 14, 190);
}
function locate(cell) {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (B.board[r][c] === cell) return { r, c };
  return null;
}
async function tapBomb(r, c) {
  if (B.tut) B.tut.ev = { kind: 'bomb' };
  await detonate(B.board[r][c], 1);
  B.mix = null;
  spendTurn();
  await afterAction(true);
}
async function detonate(bomb, mul) {
  const pos = isBomb(bomb) ? locate(bomb) : null;
  if (!pos) return;
  const r = pos.r, c = pos.c;
  B.stats.bombs++; Quest.note('bombs', 1);
  const kind = bomb.id, queue = [], counts = {};
  let cats = 0, extraFish = kind === 'fish' ? 20 : 30;
  const from = cellScreen(r, c);
  removeCell(r, c, false);
  if (kind === 'fish') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr, cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= ROWS || cc >= COLS || (dr === 0 && dc === 0)) continue;
        const o = B.board[rr][cc];
        if (!o) continue;
        if (isBomb(o)) { queue.push(o); continue; }
        if (o.id === 'can') { extraFish += CAN_FISH; addGauge(CAN_GAUGE); }
        if (isPiece(o)) { counts[o.id] = (counts[o.id] || 0) + 1; cats++; }
        removeCell(rr, cc, true);
      }
    }
    burst(from.x, from.y, '#ffd34a', 28, 260);
  } else {
    const tally = {};
    for (let rr = 0; rr < ROWS; rr++) for (let cc = 0; cc < COLS; cc++) { const o = B.board[rr][cc]; if (isPiece(o)) tally[o.id] = (tally[o.id] || 0) + 1; }
    const best = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0];
    if (best) {
      for (let rr = 0; rr < ROWS; rr++) for (let cc = 0; cc < COLS; cc++) {
        const o = B.board[rr][cc];
        if (o && o.id === best) { counts[best] = (counts[best] || 0) + 1; cats++; removeCell(rr, cc, true); const sp = cellScreen(rr, cc); shoot(from, sp, { dur: 0.22, size: 22 }); }
      }
      popAt(PIECE_BY_ID[best].emoji + PIECE_BY_ID[best].name + tr('ねこを吸収！'), from.x, from.y - 30, 'chain');
    }
    burst(from.x, from.y, '#ff9bd5', 30, 280);
  }
  B.stats.fish += extraFish;
  addGauge(cats * BOMB_GAUGE);
  colorGauge(counts, BOMB_GAUGE);
  fillBoard();
  SFX.bomb(); Native.haptic('heavy'); shake();
  await W(kind === 'rainbow' ? 0.25 : 0.1);
  const raw = PER_CAT * B.atk * (kind === 'fish' ? 1.5 + cats * 0.9 : 2 + cats * 1.1) * mul * atkMul() * (B.lead.bombMul || 1);
  const to = enemyScreen();
  SFX.mega();
  await shoot(from, to, { mega: true, dur: 0.4, size: kind === 'rainbow' ? 48 : 40 });
  hitEnemy(raw, counts, { mega: true });
  await W(0.2);
  for (const q of queue) await detonate(q, BOMB_CHAIN_MUL);
}
function hitEnemy(raw, counts, opt) {
  const e = B.enemy;
  if (!e || e.hp <= 0) return 0;
  const o = opt || {};
  let dmg = raw, broke = false;
  if (!o.fixed) {
    if (e.shield) {
      e.shieldGot += (counts && counts[e.shield.color]) || 0;
      if (e.shieldGot >= e.shield.need) broke = true;
    }
    if (broke) {
      const stun = Math.random() < SHIELD_STUN_CHANCE;
      e.shield = null; if (stun) e.stun = B.inSkill ? 2 : 3; dmg *= BREAK_MUL; SFX.breakShield(); Native.haptic('success');
      banner('BREAK!!', stun ? tr('シールド破壊！ダメージ×1.5＆2ターン気絶！') : tr('シールド破壊！ダメージ×1.5'), 'gold');
    }
    else if (e.stun > 0) dmg *= STUN_MUL;
  }
  if (B.lead && B.lead.bossMul && B.isBossWave()) dmg *= B.lead.bossMul;
  dmg = Math.max(1, Math.round(dmg));
  e.hp = Math.max(0, e.hp - dmg);
  const p = enemyScreen();
  popAt('-' + dmg, p.x + rand(-18, 18), p.y + 6, o.mega || dmg > 600 ? 'dmg big' : 'dmg');
  if (o.weak) popAt(tr('弱点！'), p.x + 34, p.y - 54, 'weak');
  if (o.reduced && !broke) popAt(tr('シールドで軽減…'), p.x, p.y + 30, 'small');
  burst(p.x, p.y, '#ffd36a', 14, 220);
  SFX[o.mega ? 'bigHit' : 'hit'](); Native.haptic(o.mega ? 'heavy' : 'light');
  const el = B.enemyEl;
  el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
  el.classList.add('hurting'); clearTimeout(B.hurtTimer); B.hurtTimer = setTimeout(() => el.classList.remove('hurting'), 750);
  shake(o.mega ? 'big' : '');
  return dmg;
}
async function afterAction(spendTurn) {
  fillBoard();
  await WF(settled, 4);
  if (B.enemy.hp <= 0) {
    await onEnemyDefeated();
    if (B.ended) return;
  } else if (spendTurn) {
    await tickTimers();
    if (B.player.hp <= 0) { await defeat(); return; }
    await enemyTurn();
    if (B.player.hp <= 0) { await defeat(); return; }
    growGrass();
    if (B.turnLimit && B.stats.turns >= B.turnLimit) { await defeat('turns'); return; }
  }
  fillBoard();
  await WF(settled, 4);
  ensureLink();
  if (B.tut) tutAdvance(false);
  B.phase = 'control';
}
async function enemyTurn() {
  await enemyTurnMain();
  if (B.guard > 0) B.guard--;
  if (B.weaken > 0) B.weaken--;
}
async function enemyTurnMain() {
  const e = B.enemy;
  if (B.tut && B.tut.step < 5) return;
  if (e.freeze > 0) { e.freeze--; if (!e.freeze) toast(tr('敵の氷がとけた！'), 1000); return; }
  if (e.stun > 0) {
    e.stun--;
    if (e.stun === 0) { banner(e.def.kind === 'boss' ? tr('ボスが目を覚ました！') : tr('敵が目を覚ました！'), '', ''); await W(0.5); }
    return;
  }
  e.turnsLeft--;
  if (e.turnsLeft > 0) return;
  e.turnsLeft = e.turnsMax;
  const el = B.enemyEl;
  if (B.barrier > 0) {
    B.barrier--;
    el.classList.remove('hit'); el.classList.add('lunge');
    await W(0.25);
    el.classList.remove('lunge');
    const hp = elScreen($('#btHpBar'), 0.5, 0.2);
    popAt(tr('🍼バリアで防いだ！'), hp.x, hp.y - 6, 'heal');
    SFX.heal(); Native.haptic('light');
    await W(0.35);
    return;
  }
  el.classList.remove('hit'); el.classList.add('lunge');
  SFX.tone(160, 0.28, 'sawtooth', 0.07, 70);
  await W(0.28);
  const junk = countOf('cuke');
  const dmg = hurtPlayer(Math.round((ENEMY_ATK_BASE + rand(0, ENEMY_ATK_RAND) + junk * 15) * enemyAtkMul(B.diffIdx, B.hard) * (e.def.kind === 'boss' ? 1.15 : 1) * (e.def.kind === 'boss' && B.mode !== 'tower' ? bossEase('atk') : 1) * (B.weaken > 0 ? 0.5 : 1)));
  B.hurtUntil = B.time + 1.0;
  SFX.hurt(); Native.haptic('heavy'); shake('big');
  const h = $('#hurt'); h.classList.remove('on'); void h.offsetWidth; h.classList.add('on');
  const hp = elScreen($('#btHpBar'), 0.5, 0.2);
  popAt('-' + dmg, hp.x, hp.y - 6, 'hurt');
  await W(0.22);
  el.classList.remove('lunge');
  if (B.player.hp > 0) {
    throwCukes(randInt(2, 3));
    if (B.gimmick) placeGimmick(B.gimmick === 'mix' ? pick(['foam', 'grass', 'timer', 'cream']) : B.gimmick, B.gimmick === 'foam' ? 2 : 1);
    else sleepCats(randInt(2, 3));
    await W(0.3);
  }
}
function awakePieces() {
  const out = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (isPiece(B.board[r][c]) && !B.board[r][c].sleep) out.push([r, c]);
  return out;
}
function placeGimmick(kind, k) {
  if (kind === 'timer' && countOf('timer') >= 2) kind = 'cream';
  if (kind === 'grass' && countOf('grass') >= GRASS_MAX) return;
  shuffleArr(awakePieces()).slice(0, k).forEach(([r, c]) => {
    const sp = cellScreen(r, c);
    if (kind === 'foam') { const o = B.board[r][c]; o.sleep = true; o.foam = true; o.bounce = 1; }
    else {
      const cell = newCell(kind); cell.spawn = 1;
      if (kind === 'cream') cell.hp = 2;
      if (kind === 'timer') cell.count = TIMER_COUNT;
      B.board[r][c] = cell;
    }
    burst(sp.x, sp.y, kind === 'grass' ? '#7ccf6a' : kind === 'timer' ? '#5a4a6a' : '#e8f6ff', 8, 120);
  });
}
function seedGimmicks(n) {
  const kinds = B.gimmick === 'mix' ? ['foam', 'grass', 'timer', 'cream'] : [B.gimmick];
  for (let i = 0; i < n; i++) placeGimmick(kinds[i % kinds.length], 1);
}
async function tickTimers() {
  let boom = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const o = B.board[r][c];
    if (!o || o.id !== 'timer') continue;
    o.count--; o.bounce = 1;
    if (o.count <= 0) {
      boom++; o.count = TIMER_COUNT;
      const sp = cellScreen(r, c); burst(sp.x, sp.y, '#ff7a4a', 22, 240);
    }
  }
  if (!boom) return;
  const dmg = hurtPlayer(Math.round(B.player.max * TIMER_DMG * boom));
  B.hurtUntil = B.time + 1.0;
  SFX.bomb(); shake('big'); Native.haptic('heavy');
  const hp = elScreen($('#btHpBar'), 0.5, 0.2);
  popAt('💣-' + dmg, hp.x, hp.y - 6, 'hurt');
  await W(0.4);
}
function growGrass() {
  if (!B.gimmick) return;
  const grass = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (B.board[r][c] && B.board[r][c].id === 'grass') grass.push([r, c]);
  let total = grass.length;
  shuffleArr(grass).forEach(([r, c]) => {
    if (total >= GRASS_MAX || Math.random() > 0.5) return;
    const nb = shuffleArr(DIRS4.map(([dr, dc]) => [r + dr, c + dc]).filter(([rr, cc]) => rr >= 0 && cc >= 0 && rr < ROWS && cc < COLS && isPiece(B.board[rr][cc]) && !B.board[rr][cc].sleep));
    if (!nb.length) return;
    const [rr, cc] = nb[0];
    const cell = newCell('grass'); cell.spawn = 1; B.board[rr][cc] = cell; total++;
  });
}
function ruleText() {
  if (B.rule === 'color' && B.ruleColor) return PIECE_BY_ID[B.ruleColor].emoji + PIECE_BY_ID[B.ruleColor].name + tr('ねこだけが大ダメージ！');
  return RULE_INFO[B.rule].desc({ turnLimit: B.turnLimit });
}
function throwCukes(k) {
  if (countOf('cuke') >= 9) return;
  const cand = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (isPiece(B.board[r][c]) && !B.board[r][c].sleep) cand.push([r, c]);
  shuffleArr(cand).slice(0, k).forEach(([r, c]) => {
    removeCell(r, c, false);
    const cell = newCell('cuke'); cell.fall = r + 1.2; cell.v = 3;
    B.board[r][c] = cell;
  });
  SFX.tone(240, 0.2, 'square', 0.05, 140);
}
function sleepCats(k) {
  const cand = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (isPiece(B.board[r][c]) && !B.board[r][c].sleep) cand.push([r, c]);
  shuffleArr(cand).slice(0, k).forEach(([r, c]) => {
    const cell = B.board[r][c]; cell.sleep = true; cell.foam = false; cell.bounce = 1;
    const sp = cellScreen(r, c);
    burst(sp.x, sp.y, '#9bb7ff', 8, 110);
  });
  SFX.tone(420, 0.3, 'sine', 0.05, 220);
}
async function onEnemyDefeated() {
  if (B.enemy.defeated) return;
  B.enemy.defeated = true;
  const boss = B.enemy.def.kind === 'boss';
  B.stats.kills++; Quest.note('kills', 1);
  B.stats.fish += boss ? 30 : 10;
  const el = B.enemyEl;
  el.classList.remove('hit', 'lunge'); el.classList.add('dead');
  const p = enemyScreen();
  burst(p.x, p.y, '#ffd36a', 36, 320); burst(p.x, p.y, '#ff9bd5', 24, 260);
  SFX.bomb(); shake('big'); Native.haptic('success');
  await W(0.75);
  if (B.mode === 'tower') { await towerNextFloor(boss); return; }
  if (boss) { await victory(); return; }
  B.wave++;
  setupWave();
  SFX.wave();
  if (B.wave === 3) {
    SFX.boss();
    const line = B.mode === 'story' && B.stage.bossStage && STORY.bossLine[B.enemy.def.id];
    $('#bossIntro').innerHTML = tr`<div class="bi-emb">${spr('fx', 'bossEmblem', '')}</div><div class="bi-title puffy">BOSS WAVE!</div><div class="bi-name">${esc(B.enemy.def.name)}があらわれた！</div>` + (line ? `<div class="bi-line">&#x300C;${esc(line)}&#x300D;</div>` : '');
    $('#bossIntro').classList.add('show');
    await W(line ? 2.4 : 1.5);
    $('#bossIntro').classList.remove('show');
  } else {
    banner('WAVE ' + B.wave + '/3', B.enemy.def.name);
    await W(0.9);
  }
  seedCans();
}
function saveTowerRun() {
  if (B.mode !== 'tower' || B.ended) return;
  S.setTowerRun({ floor: B.floor, hp: B.player.hp / B.player.max, gauge: B.gauge.slice(), gems: B.towerGems, mata: B.towerMata, newBest: B.towerNewBest, paid: B.paid, statsFish: B.stats.fish, at: Date.now() });
}
function towerFish() { return Math.round((B.stats.fish * 0.6 + (B.floor - 1) * TOWER_FISH_PER_FLOOR) * B.fishMul); }
async function towerNextFloor(boss) {
  const f = B.floor;
  if (f > S.towerBest()) {
    S.setTowerBest(f); B.towerNewBest = true;
    if (f % TOWER_GEMS_EVERY === 0) { S.addGems(TOWER_GEMS); B.towerGems += TOWER_GEMS; toast(tr`🏆 ${f}F 初到達！ 💎+${TOWER_GEMS}`, 2000); }
    else if (f % TOWER_BOSS_EVERY === 0) { S.addMata(2); B.towerMata += 2; toast(tr`🏆 ${f}F 初到達！ 🫒またたびの実+2`, 2000); }
  }
  B.floor++;
  B.diffIdx = (B.floor - 1) * TOWER_IDX_PER_FLOOR;
  payout(towerFish());
  if (boss) {
    const heal = Math.round(B.player.max * TOWER_HEAL);
    B.player.hp = Math.min(B.player.max, B.player.hp + heal);
    toast(tr`💗 ボス撃破！ HP+${heal}`, 1600);
  }
  if ((B.floor - 1) % TOWER_BOSS_EVERY === 0) {
    B.stage = STAGES[(((B.floor - 1) / TOWER_BOSS_EVERY) % WORLDS.length) * STAGES_PER_WORLD];
    const wd = WORLDS[B.stage.world];
    B.screen.style.setProperty('--bg1', wd.bg[0]); B.screen.style.setProperty('--bg2', wd.bg[1]);
    B.screen.style.setProperty('--bgimg', `url(${wd.img})`);
  }
  setupWave();
  saveTowerRun();
  SFX.wave();
  if (B.isBossWave()) {
    SFX.boss();
    const gd = B.enemy.def.guard ? B.enemy.def : null;
    $('#bossIntro').innerHTML = (gd
      ? tr`<div class="bi-emb">${spr('fx', 'bossEmblem', '')}</div><div class="bi-title puffy">${B.floor}F 塔の番人！</div><div class="bi-name">${esc(gd.name)}があらわれた！</div>` + `<div class="bi-line">&#x300C;${esc(gd.line)}&#x300D;</div>`
      : tr`<div class="bi-emb">${spr('fx', 'bossEmblem', '')}</div><div class="bi-title puffy">${B.floor}F BOSS!</div><div class="bi-name">${esc(B.enemy.def.name)}があらわれた！</div>`);
    $('#bossIntro').classList.add('show');
    await W(gd ? 2.4 : 1.5);
    $('#bossIntro').classList.remove('show');
  } else {
    banner(B.floor + 'F', B.enemy.def.name);
    await W(0.8);
  }
  renderHud(true);
  seedCans();
}
function battleExp(res) {
  if (res.mode === 'tower') return Math.max(3, (res.floor || 0) * 4);
  if (!res.win) return 3;
  if (res.mode === 'daily') return 25;
  if (res.mode === 'event') return 20;
  return Math.round((10 + Math.round(res.idx * 0.5) + (res.prev === 0 ? 5 : 0)) * (res.hard ? 1.5 : 1));
}
function payout(total) { const add = Math.max(0, total - B.paid); if (add) S.addFish(add); B.paid += add; }
async function victory() {
  B.ended = true; B.phase = 'ended';
  if (Bgm.on) Bgm.jingle('win', 'home'); else SFX.win();
  Native.haptic('success');
  confetti();
  banner('STAGE CLEAR!!', '', 'gold');
  await W(1.8);
  if (B.mode === 'daily') { dailyVictory(); return; }
  if (B.mode === 'event') { eventVictory(); return; }
  const turns = B.stats.turns, hpPct = B.player.hp / B.player.max;
  const stars = 1 + (turns <= 10 ? 1 : 0) + (hpPct >= 0.5 ? 1 : 0);
  const prev = S.starOf(B.idx, B.hard);
  const firstStar3 = stars === 3 && prev < 3;
  S.setStars(B.idx, B.hard, stars);
  Track.ev('stage_clear', { mode: 'story', stage: B.stage.label + (B.hard ? 'H' : ''), stars, turns });
  Quest.note('stars', stars);
  const fishTotal = Math.round((20 + B.idx * 2 + B.stats.fish) * B.fishMul * (B.hard ? 2 : 1) * lateFishMul(B.idx));
  payout(fishTotal);
  const gems = firstStar3 ? FIRST_STAR3_GEMS * (B.hard ? 2 : 1) : 0;
  if (gems) S.addGems(gems);
  const mata = (B.hard ? 2 : 1) + (prev === 0 ? 1 : 0);
  S.addMata(mata);
  S.setStreak(S.streak() + 1);
  const chalOk = !!B.chal && challengeMet(B.chal, B.stats, hpPct), chalAlready = S.chalDone(B.idx, B.hard);
  const chalGems = chalOk && !chalAlready ? Math.round(CHALLENGE_GEMS * (B.hard ? 1.5 : 1)) : 0;
  if (chalOk && !chalAlready) { S.setChalDone(B.idx, B.hard); S.addGems(chalGems); Track.ev('challenge', { stage: B.stage.label + (B.hard ? 'H' : ''), kind: B.chal.kind }); }
  UI.showResult({
    chal: B.chal ? { text: B.chal.text, icon: B.chal.icon, ok: chalOk, gems: chalGems, already: chalAlready } : null,
    win: true, mode: 'story', stars, prev, turns, hpPct, fish: fishTotal, gems, mata, firstStar3,
    maxChain: B.stats.maxChain, bombs: B.stats.bombs, streak: S.streak(),
    idx: B.idx, hard: B.hard,
  });
}
function eventVictory() {
  const ev = B.ev, st = S.eventState(ev);
  const stars = 1 + (B.stats.turns <= 10 ? 1 : 0) + (B.player.hp / B.player.max >= 0.5 ? 1 : 0);
  const stg = B.evStage;
  const candy = (stg ? stg.candy : ev.candyBase) + (stars === 3 ? ev.candyStar3 : 0);
  st.candy += candy; st.clears += 1;
  let firstGems = 0;
  if (stg && stg.first && !st.firsts[stg.id]) { firstGems = stg.first; st.firsts[stg.id] = 1; S.addGems(firstGems); }
  S.setEventState(st);
  const fish = Math.round((20 + B.idx * 2 + B.stats.fish) * B.fishMul);
  payout(fish);
  S.addMata(1);
  S.setStreak(S.streak() + 1);
  Track.ev('stage_clear', { mode: 'event', stars, turns: B.stats.turns });
  UI.showResult({
    win: true, mode: 'event', ev, stage: stg, stars, candy, candyTotal: st.candy, turns: B.stats.turns, hpPct: B.player.hp / B.player.max, fish, gems: firstGems, mata: 1,
    maxChain: B.stats.maxChain, bombs: B.stats.bombs, streak: S.streak(), idx: B.idx, hard: false,
  });
}
function dailyVictory() {
  const info = S.dailyInfo();
  const gems = info.done ? 0 : info.gems;
  const mata = info.done ? 1 : 3;
  if (gems) { S.addGems(gems); S.setDailyDone(); }
  S.addMata(mata);
  Track.ev('stage_clear', { mode: 'daily', turns: B.stats.turns });
  const modFish = (B.mod && B.mod.fishMul) || 1;
  const fish = Math.round((20 + B.idx * 2 + B.stats.fish) * B.fishMul / (info.done ? modFish : 1));
  payout(fish);
  S.setStreak(S.streak() + 1);
  UI.showResult({
    win: true, mode: 'daily', mod: B.mod, turns: B.stats.turns, hpPct: B.player.hp / B.player.max, fish, gems, mata,
    maxChain: B.stats.maxChain, bombs: B.stats.bombs, streak: S.streak(), idx: B.idx, hard: false,
  });
}
async function defeat(reason) {
  B.ended = true; B.phase = 'ended';
  B.loseReason = reason || '';
  Track.ev('stage_fail', { mode: B.mode, stage: B.mode === 'tower' ? B.floor + 'F' : B.stage.label, wave: B.wave });
  if (Bgm.on) Bgm.jingle('lose', 'home'); else SFX.lose();
  banner(B.loseReason === 'turns' ? tr('ターン切れ…') : tr('ねこたちがダウン…'), '', '');
  S.setStreak(0);
  await W(1.3);
  if (B.mode === 'tower') {
    S.clearTowerRun();
    const fish = towerFish();
    payout(fish);
    UI.showResult({
      win: false, mode: 'tower', floor: B.floor - 1, best: S.towerBest(), newBest: B.towerNewBest, gems: B.towerGems, mata: B.towerMata,
      turns: B.stats.turns, hpPct: 0, fish: B.paid, maxChain: B.stats.maxChain, bombs: B.stats.bombs, streak: 0, idx: 0, hard: false,
    });
    return;
  }
  const fish = Math.round(B.stats.fish * B.fishMul * 0.5);
  payout(fish);
  UI.showResult({
    win: false, mode: B.mode, mod: B.mod, stars: 0, reason: B.loseReason, turns: B.stats.turns, hpPct: 0, fish, gems: 0,
    maxChain: B.stats.maxChain, bombs: B.stats.bombs, streak: 0, idx: B.idx, hard: B.hard,
  });
}
B.continueBattle = function (free) {
  if (free) { if (B.adContinued) return false; B.adContinued = true; }
  else { if (S.gems() < CONTINUE_GEMS) return false; S.addGems(-CONTINUE_GEMS); }
  if (B.turnLimit) B.turnLimit = Math.max(B.turnLimit, B.stats.turns) + 5;
  Track.ev('continue', { mode: B.mode, free: !!free });
  B.ended = false;
  B.player.hp = B.player.max;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const cell = B.board[r][c];
    if (cell && cell.id === 'cuke') removeCell(r, c, false);
    else if (cell) cell.sleep = false;
  }
  B.enemy.turnsLeft = B.enemy.turnsMax;
  saveTowerRun();
  Bgm.play(B.isBossWave() ? 'boss' : 'battle');
  fillBoard();
  B.phase = 'busy';
  (async () => {
    try { await WF(settled, 4); ensureLink(); B.phase = 'control'; } catch (e) { if (e !== ABORT) console.error(e); }
  })();
  return true;
};
B.askSkill = function (i) {
  if (B.phase !== 'control' || B.paused || B.ended) return;
  if (B.gauge[i] < 100 || B.skillLock || B.tut || !S.skillConfirm()) { B.useSkill(i); return; }
  const k = B.kit[i], sk = SKILLS[k.skill];
  B.skillAsk = i; B.paused = true;
  $('#skcBody').innerHTML = `<div class="skc-cat">${faceSpr(k.id, 'atk', '')}</div>
    <div class="skc-name"><span class="skc-ico">${sk.icon}</span><b>${esc(sk.name)}</b></div>
    <p class="skc-desc">${esc(sk.desc)}</p>
    <small class="skc-who">${esc(k.name)}</small>`;
  UI.modal('skill', true);
};
B.skillAnswer = function (use, never) {
  const i = B.skillAsk; B.skillAsk = null;
  UI.modal('skill', false); B.paused = false;
  if (never) { S.setSkillConfirm(false); refreshSound(); toast(tr('必殺技の確認をオフにしたよ（設定でもどせる）'), 1600); }
  if (use && i !== null && i !== undefined) B.useSkill(i);
};
B.useSkill = function (i) {
  if (B.phase !== 'control' || B.paused || B.ended) return;
  if (B.gauge[i] < 100) { toast(tr('ゲージがあと') + Math.ceil(100 - B.gauge[i]) + '%', 900); SFX.tone(200, 0.1, 'square', 0.03); return; }
  if (B.skillLock) { toast(tr('スキルは1ターンに1回まで。ねこを消してから使おう！'), 1300); SFX.tone(200, 0.1, 'square', 0.03); return; }
  B.act(async () => {
    B.gauge[i] = 0;
    B.skillLock = true;
    if (B.tut) B.tut.ev = { kind: 'skill' };
    if (B.tut && B.tut.step >= 4) Store.set(KEY.tut, 1);
    B.stats.skills++;
    const k = B.kit[i], sk = SKILLS[k.skill];
    await cutin(k.id, sk.icon + ' ' + sk.name + tr('！'));
    B.inSkill = true;
    try { await SKILL_FN[k.skill](i); } finally { B.inSkill = false; }
    await afterAction(false);
  });
};
async function cutin(catId, title) {
  const el = $('#cutin');
  el.innerHTML = `<div class="ci-band"><div class="ci-spr">${faceSpr(catId, 'atk', '')}</div></div><div class="ci-title puffy">${esc(title)}</div>`;
  el.classList.add('show');
  SFX.skill(); Native.haptic('heavy');
  await W(0.6);
  el.classList.remove('show');
}
function cellsWhere(filter) {
  const out = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const o = B.board[r][c]; if (o && filter(o)) out.push([r, c]); }
  return out;
}
function skillFrom(i) { return elScreen($(`[data-skill="${i}"]`), 0.5, 0.3); }
function healPlayer(rate) {
  const heal = Math.round(B.player.max * rate);
  B.player.hp = Math.min(B.player.max, B.player.hp + heal);
  SFX.heal(); Native.haptic('success');
  const hp = elScreen($('#btHpBar'), 0.5, 0.2);
  popAt('+' + heal, hp.x, hp.y - 6, 'heal');
}
function toBombs(spots, kind) {
  spots.forEach(([r, c]) => {
    const sp = cellScreen(r, c);
    removeCell(r, c, false);
    const cell = newCell(kind); cell.spawn = 1; cell.bounce = 1;
    B.board[r][c] = cell;
    burst(sp.x, sp.y, kind === 'fish' ? '#ffe27a' : '#ff9bd5', 10, 150);
  });
  SFX.make();
}
async function blastCells(i, spots, mul, opt) {
  const counts = {}, queue = [];
  let cats = 0, fish = 0;
  spots.forEach(([r, c]) => {
    const o = B.board[r][c];
    if (!o) return;
    if (isBomb(o)) { queue.push(o); return; }
    if (o.id === 'can') { fish += CAN_FISH; addGauge(CAN_GAUGE); }
    if (isPiece(o)) { counts[o.id] = (counts[o.id] || 0) + 1; cats++; }
    removeCell(r, c, true);
  });
  B.stats.fish += cats + fish;
  fillBoard();
  const from = skillFrom(i), to = enemyScreen();
  SFX.mega(); shake('big');
  await beam(from, to);
  if (opt && opt.breakShield && B.enemy.shield) B.enemy.shieldGot = B.enemy.shield.need;
  let raw;
  if (opt && opt.noReduce) raw = Object.keys(counts).reduce((a, id) => a + counts[id], 0) * PER_CAT * B.atk * atkMul();
  else raw = colorDamage(counts, Math.max(3, cats)).raw;
  hitEnemy(Math.max(PER_CAT * B.atk * 3, raw * mul), counts, { mega: true });
  await W(0.25);
  for (const q of queue) await detonate(q, BOMB_CHAIN_MUL);
  return cats;
}
const SKILL_FN = {
  async nap() {
    healPlayer(0.35);
    let n = 0;
    cellsWhere((o) => isPiece(o) && o.sleep).forEach(([r, c]) => { const o = B.board[r][c]; o.sleep = false; o.foam = false; o.bounce = 1; n++; const sp = cellScreen(r, c); burst(sp.x, sp.y, '#a8c8ff', 8, 120); });
    if (n) banner(tr('みんな起きた！'), tr`ねむりを${n}匹ぶん解除`, 'gold');
    await W(0.45);
  },
  async snack(i) {
    const cans = cellsWhere((o) => o.id === 'can');
    cans.forEach(([r, c]) => {
      const sp = cellScreen(r, c);
      removeCell(r, c, true); B.stats.fish += CAN_FISH; addGauge(CAN_GAUGE);
      popAt('🐟+' + CAN_FISH, sp.x, sp.y, 'fish');
    });
    if (!cans.length) { B.stats.fish += 10; toast(tr('缶詰がなかったけど、お魚を10匹見つけた！'), 1400); }
    B.gauge = B.gauge.map((g, j) => (j === i ? g : Math.min(100, g + 20)));
    SFX.coin();
    banner(tr('つまみぐい！'), tr`缶詰${cans.length}個 ＋ 仲間のゲージ+20%`, 'gold');
    fillBoard();
    await W(0.5);
  },
  async box() {
    toBombs(shuffleArr(cellsWhere((o) => isPiece(o))).slice(0, 4), 'fish');
    await W(0.55);
  },
  async punch(i) {
    const reds = cellsWhere((o) => isPiece(o) && o.id === 'red');
    if (!reds.length) { toast(tr('赤いねこがいなかった…でもパンチ！'), 1400); }
    await blastCells(i, reds, 1.8);
  },
  async coin() {
    if (!B.coinUsed) { B.coinUsed = true; B.fishMul *= 2; banner(tr('お魚2倍！'), tr('このバトルで手に入るお魚が2倍'), 'gold'); }
    let spots = shuffleArr(cellsWhere((o) => isPiece(o) && o.id === 'yellow' && !o.sleep)).slice(0, 3);
    if (spots.length < 3) spots = spots.concat(shuffleArr(cellsWhere((o) => isPiece(o) && o.id !== 'yellow')).slice(0, 3 - spots.length));
    toBombs(spots, 'rainbow');
    SFX.coin();
    await W(0.55);
  },
  async barrier() {
    B.barrier = 2;
    banner(tr('ミルクバリア！'), tr('敵の攻撃を2回まで防ぐ'), 'gold');
    SFX.heal();
    await W(0.5);
  },
  async tempura(i) {
    const mid = Math.floor(ROWS / 2), spots = [];
    for (let r = mid - 1; r <= mid + 1; r++) for (let c = 0; c < COLS; c++) spots.push([r, c]);
    await blastCells(i, spots, 0.6);
  },
  async shadow(i) {
    const spots = shuffleArr(cellsWhere((o) => isPiece(o) || o.id === 'cuke')).slice(0, 10);
    await blastCells(i, spots, 1.5, { breakShield: true, noReduce: true });
  },
  async order() {
    B.atkTurns = 3;
    banner(tr('王様の号令！'), tr('3ターンのあいだ攻撃力2倍'), 'gold');
    await W(0.5);
  },
  async warp() {
    const tally = {};
    cellsWhere((o) => isPiece(o) && !o.sleep).forEach(([r, c]) => { const id = B.board[r][c].id; tally[id] = (tally[id] || 0) + 1; });
    const top = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0];
    if (top) {
      cellsWhere((o) => isPiece(o) && !o.sleep && o.id !== top).forEach(([r, c]) => {
        if (Math.random() < 0.6) { B.board[r][c].id = top; B.board[r][c].bounce = 1; }
      });
      banner(tr('こたつワープ！'), PIECE_BY_ID[top].emoji + PIECE_BY_ID[top].name + tr('ねこがいっぱい！'), 'gold');
    }
    await W(0.55);
  },
  async petal() {
    const spots = shuffleArr(cellsWhere((o) => isPiece(o) && !o.sleep && o.id !== 'red')).slice(0, 8);
    spots.forEach(([r, c]) => { const o = B.board[r][c]; o.id = 'red'; o.bounce = 1; const sp = cellScreen(r, c); burst(sp.x, sp.y, '#ffb3c8', 8, 130); });
    banner(tr('さくらふぶき！'), tr('赤いねこが') + spots.length + tr('匹ふえた！'), 'gold');
    SFX.make();
    await W(0.55);
  },
  async cross(i) {
    const mr = Math.floor(ROWS / 2), mc = Math.floor(COLS / 2), spots = [];
    for (let c = 0; c < COLS; c++) spots.push([mr, c]);
    for (let r = 0; r < ROWS; r++) if (r !== mr) spots.push([r, mc]);
    await blastCells(i, spots, 0.7);
  },
  async roll(i) {
    const centers = shuffleArr(cellsWhere(() => true).filter(([r, c]) => r > 0 && c > 0 && r < ROWS - 1 && c < COLS - 1)).slice(0, 2);
    const set = new Set(), spots = [];
    centers.forEach(([r0, c0]) => { for (let r = r0 - 1; r <= r0 + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++) if (!set.has(r * COLS + c)) { set.add(r * COLS + c); spots.push([r, c]); } });
    await blastCells(i, spots, 0.5);
  },
  async wave(i) {
    const spots = [];
    for (let r = ROWS - 2; r < ROWS; r++) for (let c = 0; c < COLS; c++) spots.push([r, c]);
    await blastCells(i, spots, 0.9);
    if (B.enemy.hp > 0) { B.enemy.turnsLeft++; toast(tr('🌊 敵の攻撃が1ターン遅れた！'), 1300); }
  },
  async tea() {
    healPlayer(0.2);
    B.guard = 2;
    banner(tr('ティータイム！'), tr('2ターンのあいだダメージ半分'), 'gold');
    await W(0.5);
  },
  async bread() {
    let n = 0;
    cellsWhere((o) => o.id === 'cuke' || o.id === 'grass' || o.id === 'cream' || o.id === 'timer').forEach(([r, c]) => { removeCell(r, c, true); n++; });
    cellsWhere((o) => isPiece(o) && o.sleep).forEach(([r, c]) => { const o = B.board[r][c]; o.sleep = false; o.foam = false; o.bounce = 1; n++; });
    const fish = 10 + n * 5;
    B.stats.fish += fish;
    SFX.coin();
    banner(tr('ふわふわ食パン！'), n ? tr`じゃまもの${n}個をパンにかえて 🐟+${fish}` : tr`焼きたてパンで 🐟+${fish}`, 'gold');
    fillBoard();
    await W(0.5);
  },
  async gift() {
    toBombs(shuffleArr(cellsWhere((o) => isPiece(o) && !o.sleep)).slice(0, 3), 'rainbow');
    healPlayer(0.15);
    banner(tr('プレゼントばらまき！'), tr('レインボー肉球ボム3つ＋HP回復！'), 'gold');
    await W(0.55);
  },
  async gaburi(i) {
    const ys = cellsWhere((o) => isPiece(o) && o.id === 'yellow');
    if (!ys.length) toast(tr('黄色いねこがいなかった…でも福をまねく！'), 1400);
    await blastCells(i, ys, 1.2);
    healPlayer(0.2);
    banner(tr('福まねきの がぶり！'), tr('HPが20%回復！'), 'gold');
    await W(0.4);
  },
  async magic() {
    toBombs(shuffleArr(cellsWhere((o) => isPiece(o) && !o.sleep)).slice(0, 3), 'rainbow');
    banner(tr('ねこねこマジック！'), tr('レインボー肉球ボムが3つ！'), 'gold');
    await W(0.55);
  },
  async freeze(i) {
    const blues = cellsWhere((o) => isPiece(o) && o.id === 'blue');
    if (!blues.length) toast(tr('青いねこがいなかった…でも凍らせる！'), 1400);
    await blastCells(i, blues, 1.2);
    if (B.enemy.hp > 0) { B.enemy.freeze = 2; toast(tr('🧊 敵が2ターン凍った！'), 1400); }
  },
  async wing() {
    healPlayer(1);
    if (!B.reviveUsed) { B.revive = true; B.reviveUsed = true; banner(tr('てんしのはね！'), tr('HP全回復＋1回だけ復活できる'), 'gold'); }
    else banner(tr('てんしのはね！'), tr('HP全回復！'), 'gold');
    await W(0.5);
  },
  async breath(i) {
    const spots = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < COLS; c++) spots.push([r, c]);
    await blastCells(i, spots, 0.75);
  },
  async thunder(i) {
    const cols = shuffleArr([...Array(COLS).keys()]).slice(0, 3), spots = [];
    cols.forEach((c) => { for (let r = 0; r < ROWS; r++) spots.push([r, c]); });
    await blastCells(i, spots, 0.7);
    if (B.enemy.hp > 0) { B.enemy.stun = Math.max(B.enemy.stun || 0, 1); banner(tr('いなずまドーン！'), tr('敵が1ターン気絶した！'), 'gold'); await W(0.4); }
  },
  async moon(i) {
    if (!B.moonUsed) { B.moonUsed = true; B.fishMul *= 1.3; }
    const purples = cellsWhere((o) => isPiece(o) && o.id === 'purple');
    if (!purples.length) toast(tr('紫のねこがいなかった…でもいただき！'), 1400);
    await blastCells(i, purples, 1.0, { breakShield: true, noReduce: true });
    if (B.enemy.hp > 0) { B.weaken = 3; banner(tr('月夜のいただき！'), tr('3ターンのあいだ敵の攻撃力が半分'), 'gold'); await W(0.4); }
  },
};
function shoot(a, b, opt) {
  const o = opt || {};
  return new Promise((res) => { B.shots.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, t: 0, dur: o.dur || 0.3, mega: !!o.mega, size: o.size || 34, res }); });
}
function beam(a, b) {
  return new Promise((res) => { B.beams.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, t: 0, hit: 0.28, dur: 0.75, res, fired: false }); });
}
function burst(x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.8);
    B.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.5 + Math.random() * 0.4, max: 0.9, size: 3 + Math.random() * 5, color, star: Math.random() < 0.4 });
  }
  if (B.parts.length > 400) B.parts.splice(0, B.parts.length - 400);
}
function confetti() {
  const w = B.fxCvs.width / B.fdpr;
  const cols = ['#ff6b6b', '#ffd34a', '#4aa8f0', '#3dbb6a', '#b27be0', '#ff9bd5'];
  for (let i = 0; i < 90; i++) B.confetti.push({ x: rand(0, w), y: rand(-200, -10), vx: rand(-30, 30), vy: rand(120, 260), r: rand(0, 6), vr: rand(-8, 8), color: pick(cols), life: 3 });
}
function popAt(text, x, y, cls) {
  const el = document.createElement('div');
  el.className = 'pop ' + (cls || '');
  el.textContent = text;
  el.style.top = y + 'px';
  B.screen.appendChild(el);
  const half = el.offsetWidth * 1.25 / 2, sw = B.screen.clientWidth;
  el.style.left = (sw > half * 2 + 12 ? Math.max(half + 6, Math.min(sw - half - 6, x)) : sw / 2) + 'px';
  setTimeout(() => el.remove(), 1100);
}
function banner(text, sub, cls) {
  const el = $('#banner');
  el.innerHTML = `<div class="bn-main puffy ${cls || ''}">${esc(text)}</div>${sub ? `<div class="bn-sub">${esc(sub)}</div>` : ''}`;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}
function toast(msg, ms) { UI.toast(msg, ms); }
function shake(kind) {
  const el = B.screen;
  el.classList.remove('shake', 'shake-big'); void el.offsetWidth;
  el.classList.add(kind === 'big' ? 'shake-big' : 'shake');
  setTimeout(() => el.classList.remove('shake', 'shake-big'), 320);
}
function buildSkillButtons() {
  const roles = B.kit.map((k, i) => ({
    cat: k.id, label: (i === 0 ? '👑' : '🐾') + PIECE_BY_ID[k.color].emoji + esc(k.name),
    skill: esc(SKILLS[k.skill].name), icon: `<span class="sk-emoji">${SKILLS[k.skill].icon}</span>`,
  }));
  $('#btSkills').innerHTML = roles.map((r, i) => `
    <button class="skill" data-skill="${i}" type="button">
      <div class="sk-face"><div class="sk-cat">${faceSpr(r.cat, 'idle', '')}</div><div class="sk-ico">${r.icon}</div></div>
      <div class="sk-role">${r.label}</div>
      <div class="sk-name">${r.skill}</div>
      <div class="sk-bar"><i></i><b>0%</b></div>
    </button>`).join('');
  B.skillEls = $$('#btSkills .skill');
}
function setHtml(key, el, html) { if (B.memo[key] !== html) { B.memo[key] = html; el.innerHTML = html; } }
function setText(key, el, txt) { if (B.memo[key] !== txt) { B.memo[key] = txt; el.textContent = txt; } }
function renderHud(force) {
  if (force) B.memo = {};
  const e = B.enemy, st = B.stage;
  if (!e || !st) return;
  const bw = B.isBossWave();
  setText('stage', $('#btStage'), B.mode === 'tower' ? tr('🗼タワー') : B.mode === 'daily' ? tr('📅デイリー') : B.mode === 'event' ? B.ev.emoji + tr('イベント') : 'STAGE ' + st.label);
  setText('wave', $('#btWave'), B.mode === 'tower' ? (bw ? (B.enemy && B.enemy.def.guard ? tr`${B.floor}F 塔の番人` : B.floor + 'F BOSS!') : B.floor + 'F') : bw ? 'BOSS WAVE!' : 'WAVE ' + B.wave + '/3');
  $('#btWave').classList.toggle('boss', bw);
  setText('fish', $('#btFish'), String(B.stats.fish));
  const pct = Math.round(e.hp / e.max * 100);
  $('#btEnHpFill').style.width = (e.hp / e.max * 100) + '%';
  setText('enhp', $('#btEnHpText'), tr`${e.hp} / ${e.max}（${pct}%）`);
  setText('enname', $('#btEnName'), (e.def.kind === 'boss' ? '👑 ' : '') + e.def.name);
  const stunned = e.stun > 0;
  const buffs = (B.barrier ? ` 🍼${B.barrier}` : '') + (B.atkTurns ? ` ⚜️${B.atkTurns}` : '') + (B.fever ? ` 🎉${B.fever}` : '') + (B.guard ? ` 🫖${B.guard}` : '') + (B.weaken ? ` 🎩${B.weaken}` : '') + (B.revive ? ' 👼' : '');
  setHtml('turn', $('#btTurn'), (stunned ? tr`😵 気絶中！あと<b>${e.stun}</b>ターン<small>攻撃なし・ダメージ×${STUN_MUL}</small>` : e.freeze ? tr`🧊 こおってる！あと<b>${e.freeze}</b>ターン` : tr`⏳ あと<b>${e.turnsLeft}</b>ターンで攻撃`) + buffs);
  $('#btTurn').classList.toggle('warn', !stunned && e.turnsLeft === 1);
  $('#btTurn').classList.toggle('stun', stunned);
  const en = B.enemyEl;
  if (stunned && !en.querySelector('.dizzy')) en.insertAdjacentHTML('beforeend', '<div class="dizzy no-icon" aria-hidden="true"><i>★</i><i>★</i><i>★</i></div>');
  en.classList.toggle('stun', stunned);
  const wk = PIECE_BY_ID[e.weak];
  setText('weak', $('#btWeak'), tr`弱点 ${wk.emoji}×${B.weakMul}`);
  const rl = $('#btRule');
  rl.style.display = B.rule ? '' : 'none';
  if (B.rule) setText('rule', rl, B.rule === 'turns' ? tr`⏱ 残り${Math.max(0, B.turnLimit - B.stats.turns)}ターン` : RULE_INFO[B.rule].icon + ' ' + ruleText());
  rl.classList.toggle('warn', B.rule === 'turns' && B.turnLimit - B.stats.turns <= 3);
  const sh = $('#btShield');
  sh.classList.toggle('on', !!e.shield);
  if (e.shield) {
    const sc = PIECE_BY_ID[e.shield.color];
    setText('shield', $('#btShieldText'), tr`${sc.emoji}${sc.name}ねこ ${Math.max(0, e.shield.need - e.shieldGot)}匹で割れる`);
  }
  $('#btHpFill').style.width = (B.player.hp / B.player.max * 100) + '%';
  setText('php', $('#btHpText'), `❤️ ${B.player.hp} / ${B.player.max}`);
  $('#btHpBar').classList.toggle('low', B.player.hp / B.player.max < 0.3);
  if (B.skillEls) {
    B.skillEls.forEach((el, i) => {
      const g = Math.floor(B.gauge[i]);
      el.querySelector('.sk-bar i').style.width = g + '%';
      setText('sk' + i, el.querySelector('.sk-bar b'), g >= 100 ? 'TAP!' : g + '%');
      el.classList.toggle('ready', g >= 100 && !B.skillLock);
      const pose = B.time < B.hurtUntil ? 'hurt' : g >= 100 ? 'joy' : 'idle';
      setHtml('face' + i, el.querySelector('.sk-cat'), faceSpr([B.team.leader, B.team.a, B.team.b][i], pose, ''));
    });
  }
  const mb = $('#mixBadge');
  mb.classList.toggle('on', !!B.mix);
  if (B.mix) setText('mix', mb, tr`⚡ ${PIECE_BY_ID[B.mix[0]].emoji}と${PIECE_BY_ID[B.mix[1]].emoji}が同じ色！`);
}
function loop(ts) {
  if (!B.active) { B.looping = false; return; }
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, Math.max(0, (ts - B.last) / 1000));
  B.last = ts;
  if (!B.paused) { B.time += dt; update(dt); }
  renderHud(false);
  drawBoard();
  drawFx();
}
function update(dt) {
  const done = [];
  for (let i = B.waits.length - 1; i >= 0; i--) {
    const w = B.waits[i];
    w.t -= dt;
    if ((w.cond && w.cond()) || w.t <= 0) { B.waits.splice(i, 1); done.push(w); }
  }
  done.forEach((w) => w.res());
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = B.board[r] && B.board[r][c];
      if (!cell) continue;
      if (cell.fall > 0) {
        cell.v += 75 * dt; cell.fall -= cell.v * dt;
        if (cell.fall <= 0) { cell.fall = 0; cell.v = 0; cell.bounce = 1; }
      }
      if (cell.bounce > 0) cell.bounce = Math.max(0, cell.bounce - dt * 3.5);
      if (cell.spawn > 0) cell.spawn = Math.max(0, cell.spawn - dt * 3.5);
    }
  }
  B.ghosts = B.ghosts.filter((g) => (g.t += dt) < 0.28);
  for (let i = B.shots.length - 1; i >= 0; i--) {
    const s = B.shots[i]; s.t += dt;
    if (s.t >= s.dur) { B.shots.splice(i, 1); s.res(); }
  }
  for (let i = B.beams.length - 1; i >= 0; i--) {
    const s = B.beams[i]; s.t += dt;
    if (!s.fired && s.t >= s.hit) { s.fired = true; s.res(); }
    if (s.t >= s.dur) B.beams.splice(i, 1);
  }
  B.parts = B.parts.filter((p) => {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.vx *= 0.985;
    return p.life > 0;
  });
  B.confetti = B.confetti.filter((p) => { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; return p.life > 0; });
}
function roundRectPath(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
}
function drawStar(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? r * 0.38 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath(); g.fill();
}
function drawPieceAt(g, cell, x, y, big) {
  const t = B.time;
  let sx = 1, sy = 1;
  const base = CS * 1.06;
  if (cell.bounce > 0) { const k = Math.sin(cell.bounce * Math.PI); sy = 1 - 0.16 * k; sx = 1 + 0.1 * k; }
  if (cell.spawn > 0) { const e = easeOutBack(clamp(1 - cell.spawn, 0, 1)); sx *= e; sy *= e; }
  if (big) { sx *= 1.18; sy *= 1.18; }
  g.save();
  g.translate(x, y + (1 - sy) * CS * 0.4);
  g.scale(sx, sy);
  if (cell.id === 'fish') {
    const k = 1 + 0.05 * Math.sin(t * 6 + x);
    g.shadowColor = '#ffe27a'; g.shadowBlur = 14;
    g.scale(k, k);
    if (!drawCell(g, 'gimmicks', 'fishGold', 0, 0, base * 1.05)) { g.fillStyle = '#ffd34a'; g.beginPath(); g.arc(0, 0, CS * 0.34, 0, 7); g.fill(); }
  } else if (cell.id === 'rainbow') {
    const k = 1 + 0.06 * Math.sin(t * 5 + y);
    g.shadowColor = '#ff9bd5'; g.shadowBlur = 16;
    g.rotate(Math.sin(t * 3) * 0.12); g.scale(k, k);
    if (!drawCell(g, 'fx', 'pawRainbow', 0, 0, base * 1.05)) { g.fillStyle = '#ff9bd5'; g.beginPath(); g.arc(0, 0, CS * 0.34, 0, 7); g.fill(); }
  } else if (cell.id === 'cuke') {
    g.rotate(-0.18);
    if (!drawCell(g, 'enemies', 'cuke', 0, 0, base * 1.08)) { g.fillStyle = '#3a8f3a'; g.fillRect(-CS * 0.16, -CS * 0.38, CS * 0.32, CS * 0.76); }
  } else if (cell.id === 'can' && drawCell(g, 'gimmicks', 'can', 0, 0, base * 0.98)) {
  } else if (cell.id === 'can') {
    const w = CS * 0.74, h = CS * 0.62;
    g.lineWidth = 3.5; g.strokeStyle = '#5A3825';
    const grd = g.createLinearGradient(0, -h / 2, 0, h / 2); grd.addColorStop(0, '#fff0c8'); grd.addColorStop(1, '#e9b25f');
    g.fillStyle = grd; roundRectPath(g, -w / 2, -h / 2, w, h, 9); g.fill(); g.stroke();
    g.fillStyle = '#d98b4a'; roundRectPath(g, -w / 2, -h / 2, w, h * 0.22, 7); g.fill(); g.stroke();
    drawCell(g, 'gimmicks', 'fishBlue', 0, h * 0.1, w * 0.78);
  } else if (cell.id === 'grass') {
    g.rotate(Math.sin(t * 2 + x) * 0.06);
    if (!drawCell(g, 'gimmicks', 'grass', 0, 0, base * 1.02)) {
      g.fillStyle = '#5fbf5a'; g.strokeStyle = '#5A3825'; g.lineWidth = 3;
      for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(k * CS * 0.16, CS * 0.32); g.quadraticCurveTo(k * CS * 0.3, -CS * 0.1, k * CS * 0.1, -CS * 0.36); g.quadraticCurveTo(k * CS * 0.05, 0, k * CS * 0.16 + CS * 0.08, CS * 0.32); g.fill(); g.stroke(); }
    }
  } else if (cell.id === 'cream' && Assets.img.gimmicks) {
    drawCell(g, 'gimmicks', 'cream', 0, 0, base * 0.98);
    if ((cell.hp || 2) < 2) {
      const w = CS * 0.7, h = CS * 0.62;
      g.strokeStyle = '#5A3825'; g.lineWidth = 3; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(-w * 0.12, -h * 0.2); g.lineTo(w * 0.02, h * 0.02); g.lineTo(-w * 0.1, h * 0.16); g.lineTo(w * 0.06, h * 0.42);
      g.moveTo(w * 0.02, h * 0.02); g.lineTo(w * 0.24, h * 0.1); g.stroke();
    }
  } else if (cell.id === 'cream') {
    const w = CS * 0.78, h = CS * 0.7;
    g.lineWidth = 3.5; g.strokeStyle = '#5A3825';
    const grd = g.createLinearGradient(0, -h / 2, 0, h / 2); grd.addColorStop(0, '#fffaf4'); grd.addColorStop(1, (cell.hp || 2) >= 2 ? '#f5c9d8' : '#f9e2ea');
    g.fillStyle = grd; roundRectPath(g, -w / 2, -h / 2, w, h, 14); g.fill(); g.stroke();
    g.fillStyle = '#ff8fb0'; g.beginPath(); g.arc(-w * 0.2, -h * 0.18, CS * 0.06, 0, 7); g.arc(w * 0.18, -h * 0.05, CS * 0.05, 0, 7); g.fill();
    if ((cell.hp || 2) < 2) { g.strokeStyle = '#8a5a45'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-w * 0.1, -h * 0.45); g.lineTo(0, -h * 0.1); g.lineTo(-w * 0.12, h * 0.1); g.lineTo(w * 0.05, h * 0.42); g.stroke(); }
  } else if (cell.id === 'timer' && Assets.img.gimmicks) {
    const warn = (cell.count || 0) <= 2, k = warn ? 1 + 0.06 * Math.sin(t * 12) : 1, sz = base * 1.0;
    g.scale(k, k);
    if (warn) { g.shadowColor = '#ff5a4a'; g.shadowBlur = 12 + 6 * Math.sin(t * 12); }
    drawCell(g, 'gimmicks', 'timer', 0, 0, sz);
    g.shadowBlur = 0;
    g.fillStyle = warn ? '#e2443a' : '#5A3825'; g.font = `900 ${Math.round(CS * 0.34)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(cell.count || 0), -sz * 0.024, sz * 0.083 + CS * 0.015);
  } else if (cell.id === 'timer') {
    const rr = CS * 0.36, warn = (cell.count || 0) <= 2, k = warn ? 1 + 0.06 * Math.sin(t * 12) : 1;
    g.scale(k, k);
    g.lineWidth = 3.5; g.strokeStyle = '#5A3825';
    g.fillStyle = warn ? '#e2544a' : '#5b4a6e'; g.beginPath(); g.arc(0, CS * 0.04, rr, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = '#5A3825'; g.beginPath(); g.moveTo(rr * 0.4, -rr * 0.75); g.quadraticCurveTo(rr * 0.8, -rr * 1.25, rr * 1.05, -rr * 1.05); g.stroke();
    g.fillStyle = '#ffd34a'; g.beginPath(); g.arc(rr * 1.05, -rr * 1.05, CS * 0.06 + 0.02 * CS * Math.sin(t * 15), 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = `900 ${Math.round(CS * 0.38)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(cell.count || 0), 0, CS * 0.06);
  } else if (isPiece(cell) && cell.sleep && cell.foam && Assets.img.gimmicks) {
    const wob = 1 + 0.03 * Math.sin(t * 3 + x + y);
    g.scale(wob, 1 / wob);
    drawCell(g, 'gimmicks', 'foam', 0, 0, base * 1.0);
  } else if (isPiece(cell) && cell.sleep && cell.foam) {
    if (!drawCell(g, 'puyo', cell.id, 0, 0, base)) { g.fillStyle = PIECE_BY_ID[cell.id].color; g.beginPath(); g.arc(0, 0, CS * 0.4, 0, 7); g.fill(); }
    const wob = 1 + 0.03 * Math.sin(t * 3 + x + y);
    g.scale(wob, 1 / wob);
    const grd = g.createRadialGradient(-CS * 0.12, -CS * 0.14, CS * 0.04, 0, 0, CS * 0.48);
    grd.addColorStop(0, 'rgba(255,255,255,.98)'); grd.addColorStop(0.7, 'rgba(225,244,255,.95)'); grd.addColorStop(1, 'rgba(170,215,245,.95)');
    g.fillStyle = grd; g.strokeStyle = '#7fb3d9'; g.lineWidth = 2.5;
    g.beginPath(); g.arc(0, 0, CS * 0.46, 0, 7); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(-CS * 0.15, -CS * 0.18, CS * 0.1, CS * 0.06, -0.6, 0, 7); g.fill();
  } else if (isPiece(cell)) {
    const sleepArt = cell.sleep && Assets.img.puyoSleep;
    if (cell.sleep && !sleepArt) g.globalAlpha = 0.72;
    let face = 'puyo';
    if (sleepArt) face = 'puyoSleep';
    else if (big) face = 'puyoHappy';
    else if (!cell.sleep && piecesWorried()) { face = 'puyoWorried'; g.translate(Math.sin(t * 40 + x * 0.7) * 0.8, 0); }
    if (!drawCell(g, face, cell.id, 0, 0, base) && !drawCell(g, 'puyo', cell.id, 0, 0, base)) { g.fillStyle = PIECE_BY_ID[cell.id].color; g.beginPath(); g.arc(0, 0, CS * 0.4, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    if (cell.sleep) {
      if (!sleepArt) { g.fillStyle = 'rgba(80,90,150,.18)'; g.beginPath(); g.arc(0, 0, CS * 0.44, 0, 7); g.fill(); }
      drawCell(g, 'fx', 'sleepBubble', CS * 0.22, -CS * 0.24 + Math.sin(t * 2 + x) * 2, CS * (sleepArt ? 0.42 : 0.52));
    }
  }
  g.restore();
}
function piecesWorried() {
  const e = B.enemy;
  return !!e && !B.ended && !B.tut && e.turnsLeft === 1 && !(e.stun > 0) && !(e.freeze > 0) && !(B.barrier > 0) && e.hp > 0;
}
function drawBoard() {
  const g = B.g;
  if (!g) return;
  g.setTransform(B.sc, 0, 0, B.sc, 0, 0);
  g.clearRect(0, 0, BW, BH);
  g.save();
  g.beginPath(); g.rect(0, 0, BW, BH); g.clip();
  const tile = B.ev ? B.ev.tile : WORLDS[B.stage ? B.stage.world : 0].tile;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { g.fillStyle = tile[(r + c) % 2]; g.fillRect(c * CS, r * CS, CS, CS); }
  if (!B.board.length) { g.restore(); return; }
  const inTrace = new Set(B.trace.map((p) => p.r * COLS + p.c));
  const mixOn = B.mix;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = B.board[r][c];
      if (!cell || inTrace.has(r * COLS + c)) continue;
      const x = (c + 0.5) * CS, y = (r - cell.fall + 0.5) * CS;
      if (mixOn && mixOn.indexOf(cell.id) >= 0 && !cell.sleep) {
        g.fillStyle = 'rgba(255,230,90,' + (0.35 + 0.2 * Math.sin(B.time * 8)) + ')';
        g.beginPath(); g.arc(x, y, CS * 0.5, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, CS * 0.48, 0, Math.PI * 2); g.stroke();
      }
      drawPieceAt(g, cell, x, y, false);
    }
  }
  B.ghosts.forEach((gh) => {
    const u = gh.t / 0.28;
    g.save(); g.globalAlpha = 1 - u; g.translate(gh.x, gh.y); g.scale(1 + 0.6 * u, 1 + 0.6 * u);
    if (PIECE_BY_ID[gh.id]) drawCell(g, 'puyo', gh.id, 0, 0, CS * 1.06);
    else if (gh.id === 'cuke') drawCell(g, 'enemies', 'cuke', 0, 0, CS * 1.1);
    else if (gh.id === 'fish') drawCell(g, 'gimmicks', 'fishGold', 0, 0, CS * 1.1);
    else if (gh.id === 'rainbow') drawCell(g, 'fx', 'pawRainbow', 0, 0, CS * 1.05);
    else if (gh.id === 'can') drawCell(g, 'gimmicks', 'can', 0, 0, CS * 0.98);
    g.restore();
  });
  if (B.trace.length) drawTrace(g);
  else if (B.tut && B.tut.path && B.phase === 'control') drawTutHand(g);
  g.restore();
}
const TUT_TEXT = {
  1: tr('同じ色のねこを<b>3匹</b>、指でなぞってつなげよう！<br>指をはなすと攻撃するよ'),
  2: tr('いいね！こんどは<b>5匹</b>つなげてみよう。<br><b>金魚ボム</b>ができるよ'),
  3: tr('<b>金魚ボム</b>ができた！<br>ボムを<b>タップ</b>すると、まわりごと消えるよ'),
  4: tr('ゲージが<b>100%</b>になったよ！<br>光っている<b>ねこのボタン</b>をタップして<b>必殺技</b>！'),
  5: tr('これで準備OK！🎉<br>敵の<b>「あと○ターンで攻撃」</b>に気をつけて、たおそう！'),
};
function tutUI() {
  const box = $('#tutBox'), hand = $('#tutHand');
  if (!box) return;
  const skBtn = $('[data-skill="0"]');
  if (!B.tut) {
    box.classList.remove('show'); hand.classList.remove('show');
    if (skBtn) skBtn.classList.remove('tut-glow');
    return;
  }
  $('#tutText').innerHTML = TUT_TEXT[B.tut.step] || '';
  if (!$('#tutFace').firstChild) $('#tutFace').innerHTML = faceSpr('white', 'joy', '');
  box.classList.add('show');
  box.classList.toggle('low', B.tut.step === 5 || (B.tut.step === 3 && B.tut.path && B.tut.path[0].r < 3));
  if (B.tut.step === 4 && skBtn) {
    const sr = $('#screen-battle').getBoundingClientRect(), br = skBtn.getBoundingClientRect();
    hand.style.left = (br.left - sr.left + br.width * 0.55) + 'px';
    hand.style.top = (br.top - sr.top + br.height * 0.35) + 'px';
    hand.classList.add('show'); skBtn.classList.add('tut-glow');
  } else { hand.classList.remove('show'); if (skBtn) skBtn.classList.remove('tut-glow'); }
}
function tutArrange(path, id) {
  const inP = new Set(path.map(([r, c]) => r * COLS + c));
  const other = B.colors.find((x) => x !== id);
  path.forEach(([r, c]) => { const cell = newCell(id); cell.bounce = 1; B.board[r][c] = cell; });
  path.forEach(([r, c]) => {
    for (const [dr, dc] of DIRS8) {
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= ROWS || nc >= COLS || inP.has(nr * COLS + nc)) continue;
      const o = B.board[nr][nc];
      if (!o || (isPiece(o) && o.id === id)) B.board[nr][nc] = newCell(other);
    }
  });
  B.tut.path = path.map(([r, c]) => ({ r, c }));
  B.tut.t0 = B.time;
}
function tutAdvance(start) {
  const T = B.tut, ev = T.ev;
  T.ev = null;
  if (!start) {
    if (T.step === 1 && ev && ev.kind === 'stroke') T.step = 2;
    else if (T.step === 2 && ev && ev.kind === 'stroke' && ev.n >= 5) T.step = 3;
    else if (T.step === 2 && ev && ev.kind === 'stroke') toast(tr('おしい！5匹つなげてみよう'), 1400);
    else if (T.step === 3 && ((ev && ev.kind === 'bomb') || !cellsWhere((o) => isBomb(o)).length)) T.step = 4;
    else if (T.step === 4 && ev && ev.kind === 'skill') T.step = 5;
  }
  const c0 = B.colors[0], c1 = B.colors[1];
  if (T.step === 1) tutArrange([[4, 1], [4, 2], [4, 3]], c0);
  else if (T.step === 2) tutArrange([[5, 0], [4, 1], [5, 2], [4, 3], [5, 4]], c1);
  else if (T.step === 3) {
    let b = cellsWhere((o) => isBomb(o))[0];
    if (!b) { B.board[4][2] = newCell('fish'); b = [4, 2]; }
    T.path = [{ r: b[0], c: b[1] }]; T.t0 = B.time;
  } else if (T.step === 4) {
    T.path = null;
    B.gauge[0] = 100; B.skillLock = false;
    renderHud(true);
  } else if (T.step === 5) {
    T.path = null;
    Store.set(KEY.tut, 1);
    Track.ev('tutorial_done', {});
    tutUI();
    setTimeout(() => { if (B.tut === T) { B.tut = null; tutUI(); } }, 4200);
    return;
  }
  tutUI();
}
B.tutSkip = function () {
  if (!B.tut) return;
  Store.set(KEY.tut, 1);
  B.tut = null; tutUI();
};
function drawTutHand(g) {
  const P = B.tut.path.map((p) => ({ x: (p.c + 0.5) * CS, y: (p.r + 0.5) * CS })), t = B.time - B.tut.t0;
  let hx, hy, press = 1;
  const onP = new Set(B.tut.path.map((p) => p.r * COLS + p.c));
  g.fillStyle = 'rgba(40,25,30,.5)';
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (onP.has(r * COLS + c) || !B.board[r][c]) continue;
    g.beginPath(); g.arc((c + 0.5) * CS, (r + 0.5) * CS, CS * 0.48, 0, 7); g.fill();
  }
  if (P.length === 1) {
    const u = (t % 1.2) / 1.2;
    hx = P[0].x; hy = P[0].y; press = u < 0.3 ? 0.85 : 1;
    g.save(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.globalAlpha = 1 - u;
    g.beginPath(); g.arc(hx, hy, CS * (0.35 + 0.35 * u), 0, 7); g.stroke(); g.restore();
  } else {
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    g.setLineDash([2, 16]); g.lineDashOffset = -t * 40;
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 9;
    g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke(); g.restore();
    P.forEach((p) => {
      g.save(); g.globalAlpha = 0.65 + 0.35 * Math.sin(t * 6); g.strokeStyle = '#fff'; g.lineWidth = 5;
      g.beginPath(); g.arc(p.x, p.y, CS * 0.46, 0, 7); g.stroke(); g.restore();
    });
    const seg = 0.45, total = seg * (P.length - 1) + 0.9, u = t % total;
    const k = Math.min(P.length - 1 - 1e-6, u / seg), i = Math.floor(k), f = k - i;
    const a = P[i], b = P[Math.min(i + 1, P.length - 1)];
    hx = lerp(a.x, b.x, f); hy = lerp(a.y, b.y, f);
  }
  g.save(); g.translate(hx, hy); g.scale(press, press);
  g.font = `${Math.round(CS * 0.78)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'top';
  g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 6;
  g.fillText('👆', CS * 0.08, -CS * 0.06);
  g.restore();
}
function traceHint(n) {
  if (n < 3) return { text: tr`あと${3 - n}匹`, color: '#8a6a55' };
  if (n === 4) return { text: tr('4匹！あと1匹で金魚ボム'), color: '#e08a00' };
  if (n === 5) return { text: tr('5匹！金魚ボム'), color: '#e08a00' };
  if (n === 6) return { text: tr('6匹！あと1匹でレインボー'), color: '#e0559a' };
  if (n >= 7) return { text: tr`${n}匹！レインボーボム`, color: '#d0409a' };
  return { text: tr`${n}匹 OK！`, color: '#2f9e4f' };
}
function drawTrace(g) {
  const t = B.trace, n = t.length, t0 = B.time;
  const first = B.board[t[0].r][t[0].c];
  const col = (first && PIECE_BY_ID[first.id] && PIECE_BY_ID[first.id].color) || '#ff7fa8';
  const inT = new Set(t.map((p) => p.r * COLS + p.c));
  g.fillStyle = 'rgba(40,25,30,.42)';
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const cell = B.board[r][c];
    if (!cell || inT.has(r * COLS + c) || inGroup(cell)) continue;
    g.beginPath(); g.arc((c + 0.5) * CS, (r + 0.5) * CS, CS * 0.47, 0, 7); g.fill();
  }
  const last = t[n - 1];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const r = last.r + dr, c = last.c + dc;
    if ((!dr && !dc) || r < 0 || c < 0 || r >= ROWS || c >= COLS || inT.has(r * COLS + c)) continue;
    const cell = B.board[r][c];
    if (!inGroup(cell)) continue;
    g.save(); g.globalAlpha = 0.55 + 0.4 * Math.sin(t0 * 9);
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.setLineDash([7, 6]); g.lineDashOffset = -t0 * 30;
    g.beginPath(); g.arc((c + 0.5) * CS, (r + 0.5) * CS, CS * 0.46, 0, 7); g.stroke(); g.restore();
  }
  const pts = t.map((p) => ({ x: (p.c + 0.5) * CS, y: (p.r + 0.5) * CS }));
  pts.forEach((p) => {
    const grd = g.createRadialGradient(p.x, p.y, CS * 0.2, p.x, p.y, CS * 0.56);
    grd.addColorStop(0, col); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.globalAlpha = 0.75; g.fillStyle = grd; g.beginPath(); g.arc(p.x, p.y, CS * 0.56, 0, 7); g.fill(); g.globalAlpha = 1;
  });
  g.lineCap = 'round'; g.lineJoin = 'round';
  const fp = B.lastPt && B.ptr !== null ? B.lastPt : null;
  const path = (toFinger) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); if (toFinger && fp) g.lineTo(fp.x, fp.y); };
  path(true); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 22; g.stroke();
  path(true); g.strokeStyle = col; g.lineWidth = 13; g.stroke();
  t.forEach((p) => { const cell = B.board[p.r][p.c]; if (cell) drawPieceAt(g, cell, (p.c + 0.5) * CS, (p.r + 0.5) * CS, true); });
  if (n > 1 || fp) {
    g.save(); g.globalAlpha = 0.9;
    path(true); g.strokeStyle = '#fff'; g.lineWidth = 10; g.stroke();
    path(true); g.strokeStyle = col; g.lineWidth = 5; g.stroke();
    g.restore();
    pts.forEach((p) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x, p.y, 6, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(p.x, p.y, 3.5, 0, 7); g.fill(); });
  }
  g.font = `900 ${Math.round(CS * 0.24)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  pts.forEach((p, i) => {
    const x = p.x + CS * 0.3, y = p.y + CS * 0.3;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, CS * 0.15, 0, 7); g.fill();
    g.strokeStyle = col; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#5A3825'; g.fillText(String(i + 1), x, y + 1);
  });
  const lp = pts[n - 1];
  g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(lp.x, lp.y, CS * 0.58 + 2 * Math.sin(t0 * 10), 0, 7); g.stroke();
  const h = traceHint(n);
  g.font = `900 ${Math.round(CS * 0.3)}px sans-serif`;
  const w = g.measureText(h.text).width + CS * 0.5, bh = CS * 0.5;
  let bx = clamp(lp.x, w / 2 + 4, BW - w / 2 - 4), by = lp.y - CS * 1.05;
  if (by - bh / 2 < 2) by = lp.y + CS * 1.05;
  g.fillStyle = '#fff'; g.strokeStyle = h.color; g.lineWidth = 4;
  roundRectPath(g, bx - w / 2, by - bh / 2, w, bh, bh / 2); g.fill(); g.stroke();
  g.fillStyle = h.color; g.fillText(h.text, bx, by + 1);
}
function drawFx() {
  const g = B.fg;
  if (!g) return;
  g.setTransform(B.fdpr, 0, 0, B.fdpr, 0, 0);
  g.clearRect(0, 0, B.fxCvs.width / B.fdpr, B.fxCvs.height / B.fdpr);
  B.shots.forEach((s) => {
    const u = clamp(s.t / s.dur, 0, 1), e = 0.35 * u + 0.65 * u * u;
    const x = lerp(s.x0, s.x1, e), y = lerp(s.y0, s.y1, e);
    const tx = lerp(s.x0, s.x1, Math.max(0, e - 0.28)), ty = lerp(s.y0, s.y1, Math.max(0, e - 0.28));
    g.save(); g.lineCap = 'round';
    g.strokeStyle = s.mega ? 'rgba(255,214,90,.55)' : 'rgba(255,150,190,.5)';
    g.lineWidth = s.size * 0.55; g.beginPath(); g.moveTo(tx, ty); g.lineTo(x, y); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = s.size * 0.18; g.beginPath(); g.moveTo(tx, ty); g.lineTo(x, y); g.stroke();
    g.translate(x, y);
    if (s.mega) { g.rotate(B.time * 9); drawCell(g, 'fx', 'megaBlast', 0, 0, s.size * 2.1); }
    else { g.rotate(Math.atan2(s.y1 - s.y0, s.x1 - s.x0) + Math.PI / 4); drawCell(g, 'fx', 'shot', 0, 0, s.size * 1.6); }
    g.restore();
  });
  B.beams.forEach((b) => {
    const u = b.t / b.dur, grow = clamp(b.t / b.hit, 0, 1);
    const alpha = u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45;
    const x1 = lerp(b.x0, b.x1, grow), y1 = lerp(b.y0, b.y1, grow);
    g.save(); g.lineCap = 'round'; g.globalAlpha = Math.max(0, alpha);
    g.strokeStyle = 'rgba(255,120,190,.55)'; g.lineWidth = 46 * (1 - u * 0.5); g.beginPath(); g.moveTo(b.x0, b.y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = 'rgba(255,230,120,.9)'; g.lineWidth = 26 * (1 - u * 0.5); g.beginPath(); g.moveTo(b.x0, b.y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = 10 * (1 - u * 0.5); g.beginPath(); g.moveTo(b.x0, b.y0); g.lineTo(x1, y1); g.stroke();
    drawCell(g, 'fx', 'megaBlast', x1, y1, 120 * grow);
    g.restore();
  });
  B.parts.forEach((p) => {
    g.globalAlpha = clamp(p.life / p.max * 1.6, 0, 1); g.fillStyle = p.color;
    if (p.star) drawStar(g, p.x, p.y, p.size * 1.5);
    else { g.beginPath(); g.arc(p.x, p.y, p.size * 0.7, 0, Math.PI * 2); g.fill(); }
  });
  g.globalAlpha = 1;
  B.confetti.forEach((p) => {
    g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.color; g.fillRect(-4, -2, 9, 5); g.restore();
  });
}
B.debug = {
  holes, hasLink, settled, fillBoard,
  strokeClear, SKILL_FN,
  detonate(r, c, mul) { return detonate(B.board[r][c], mul || 1); },
  findPath(minLen, colorId) {
    for (let r0 = 0; r0 < ROWS; r0++) {
      for (let c0 = 0; c0 < COLS; c0++) {
        const c = B.board[r0][c0];
        if (!isPiece(c) || c.sleep || (colorId && c.id !== colorId)) continue;
        const path = [[r0, c0]], seen = new Set([r0 * COLS + c0]);
        let found = null;
        const dfs = () => {
          if (found) return;
          if (path.length >= minLen) { found = path.slice(); return; }
          const last = path[path.length - 1];
          for (const [dr, dc] of DIRS8) {
            const nr = last[0] + dr, nc = last[1] + dc;
            if (nr < 0 || nc < 0 || nr >= ROWS || nc >= COLS || seen.has(nr * COLS + nc)) continue;
            const o = B.board[nr][nc];
            if (!isPiece(o) || o.sleep || o.id !== c.id) continue;
            seen.add(nr * COLS + nc); path.push([nr, nc]); dfs();
            if (found) return;
            path.pop(); seen.delete(nr * COLS + nc);
          }
        };
        dfs();
        if (found) return found;
      }
    }
    return null;
  },
  stroke(path) {
    const cv = B.cvs, b = cv.getBoundingClientRect(), k = b.width / BW;
    const ev = (type, p) => cv.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: b.left + (p[1] + 0.5) * CS * k, clientY: b.top + (p[0] + 0.5) * CS * k, bubbles: true, isPrimary: true }));
    ev('pointerdown', path[0]);
    for (let i = 1; i < path.length; i++) ev('pointermove', path[i]);
    ev('pointerup', path[path.length - 1]);
  },
  snapshot() {
    return B.board.map((row) => row.map((c) => (c ? (c.sleep ? 'z' : '') + c.id[0] + (c.id === 'cuke' ? 'k' : '') : '.')).join(' ')).join('\n');
  },
};
