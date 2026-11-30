'use strict';
const SLOT_DEF = [
  { k: 'leader', label: tr('👑リーダー'),  desc: tr('リーダーはゲージ50%スタート＋リーダー特性が発動！') },
  { k: 'a',      label: tr('🐾サポート1'), desc: tr('得意な色がちがう猫を組むと、どの色でもゲージがたまる') },
  { k: 'b',      label: tr('🐾サポート2'), desc: tr('同じ得意な色をそろえると、その色の攻撃がもっと上がる') },
];
function leaderHtml(id, isLead) {
  const L = LEADER[id]; if (!L) return '';
  return `<div class="td-lead ${isLead ? 'on' : ''}"><b>${tr`👑 リーダー特性「${L.name}」`}</b><span>${L.desc}</span>${isLead ? '' : `<small>${tr('リーダーにすると発動')}</small>`}</div>`;
}
function kitText(c) { const p = PIECE_BY_ID[c.color]; return `${p.emoji}${p.name}`; }
const UI = {
  cur: 'loading', teamSlot: 0, teamFocus: null, missionTab: 'daily', busy: false, toastTimer: 0,
  show(name) {
    UI.cur = name;
    if (name !== 'battle') Bgm.play('home');
    ['team', 'mission', 'help', 'login', 'shop', 'event'].forEach((m) => UI.modal(m, false));
    $$('.screen').forEach((s) => s.classList.toggle('active', s.id === 'screen-' + name));
    if (name === 'home') renderHome();
    else if (name === 'stages') renderStages();
    else if (name === 'gacha') renderGacha();
  },
  modal(id, on) { $('#modal-' + id).classList.toggle('show', !!on); },
  toast(msg, ms) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(UI.toastTimer);
    UI.toastTimer = setTimeout(() => el.classList.remove('show'), ms || 1600);
  },
  afterRestore() {
    if (UI.cur === 'home') renderHome();
    else if (UI.cur === 'stages') renderStages();
    else if (UI.cur === 'gacha') renderGacha();
    if ($('#modal-team').classList.contains('show')) renderTeam();
    if ($('#modal-mission').classList.contains('show')) renderMission();
    Bgm.init();
    refreshSound();
  },
};
function stars(n, total) {
  let s = '';
  for (let i = 0; i < (total || 3); i++) s += `<span class="${i < n ? 'on' : ''}">★</span>`;
  return s;
}
function starsOfCat(n) { return '★'.repeat(n); }
function renderHome() {
  Cloud.maybeAsk();
  applyHomeBg();
  $('#hFish').textContent = S.fish();
  $('#hGem').textContent = S.gems();
  refreshSound();
  const t = S.team();
  const evn = S.event();
  $('#homeEvent').style.display = evn ? '' : 'none';
  if (evn) $('#homeEvent').innerHTML = tr`${evn.ev.emoji} ${esc(evn.ev.name)} 開催中！ <small>あと${evn.daysLeft}日</small>`;
  $('#app').classList.toggle('snowy', !!(evn && evn.ev.snow));
  const deco = evn && evn.ev.deco && !eventHomeBgOn() ? ({ xmas: '🎄', newyear: '🎍' })[evn.ev.deco] : '';
  $('#homeDeco').innerHTML = deco ? `<span class="d l">${deco}</span><span class="d r">${deco}</span>` : '';
  $('#homeBadge').innerHTML = tr`🔥現在<b>${S.streak()}</b>連勝中！　🐾チームLv.<b>${S.teamLevel()}</b>`;
  const slots = [{ id: t.a, cls: 'sub l', mark: '🐾' }, { id: t.leader, cls: 'lead', mark: '👑' }, { id: t.b, cls: 'sub r', mark: '🐾' }];
  $('#homeStage').innerHTML = slots.map((s, i) => `
    <div class="hcat ${s.cls}" data-act="hcat" data-id="${s.id}">
      <div class="hc-hop"><div class="hc-breathe" style="animation-delay:${(-i * 0.8).toFixed(1)}s">${faceSpr(s.id, 'idle', '')}</div></div>
      <div class="plate"><small>${s.mark}Lv.${S.lv(s.id)}</small><b style="font-size:${plateSize(CAT_BY_ID[s.id].name)}em">${esc(CAT_BY_ID[s.id].name)}</b></div>
    </div>`).join('');
  $('#missionDot').classList.toggle('on', Quest.hasClaimable());
  $('#dexDot').classList.toggle('on', S.dexClaimable().length > 0);
  renderNewsDot();
  renderRusuBtn();
  renderRankPill();
}
function renderStages() {
  const hard = S.hard();
  $('#segNormal').classList.toggle('on', !hard);
  $('#segHard').classList.toggle('on', hard);
  $('#stFish').textContent = S.fish();
  const dl = S.dailyInfo(), towerOpen = S.starOf(TOWER_UNLOCK, false) > 0, evn = S.event();
  const card = (cls, act, icon, title, sub, note, dis) => `<button class="sp-btn ${cls}" data-act="${act}" type="button" ${dis ? 'aria-disabled="true"' : ''}>
      <span class="sp-ico">${icon}</span><span class="sp-txt"><b>${title}</b><span>${sub}</span><small>${note}</small></span></button>`;
  const evCard = evn ? card('event wide', 'openEvent', evn.ev.emoji, esc(evn.ev.name), esc(evn.ev.stageName),
    tr`${evn.ev.item.emoji}${S.eventState(evn.ev).candy}個 ・ あと${evn.daysLeft}日`) : '';
  const special = `${evCard}<div class="sp-row">
    ${card('daily' + (dl.done ? ' done' : ''), 'daily', '<i class="ic ic-daily"></i>', tr('今日のデイリー'), esc(dl.mod.name),
      dl.done ? tr('✅ 今日のダイヤ受け取りずみ') : tr`初クリアで💎${dl.gems}`)}
    ${card('tower' + (towerOpen ? '' : ' locked'), 'tower', '<i class="ic ic-tower"></i>', tr('むぎゅタワー'),
      towerOpen ? tr`自己ベスト ${S.towerBest()}F` : tr`🔒 STAGE ${STAGES[TOWER_UNLOCK].label} クリアで解放`, tr('どこまでのぼれる？'))}
  </div>`;
  let cur = 0;
  STAGES.forEach((st) => { if (S.unlocked(st.idx, hard)) cur = st.world; });
  if (UI.openWorld === undefined || UI.openWorldHard !== hard) { UI.openWorld = cur; UI.openWorldHard = hard; }
  $('#worldList').innerHTML = special + WORLDS.map((w, wi) => {
    const list = STAGES.filter((st) => st.world === wi);
    const cleared = list.reduce((a, st) => a + S.starOf(st.idx, hard), 0), maxStar = list.length * 3;
    const chal = list.filter((st) => S.chalDone(st.idx, hard)).length;
    const reachable = list.some((st) => S.unlocked(st.idx, hard)), open = UI.openWorld === wi && reachable;
    const first = list[0], gated = !hard && !reachable && first && first.idx > 0 && S.starOf(first.idx - 1, false) > 0 && !S.gateOpen(first.idx);
    const gateChip = gated ? `<span class="wh-chip gate">${tr`🔒 前のワールドで★${S.worldStars(wi - 1, false)}/${WORLD_GATE_STARS}`}</span>` : '';
    const gm = WORLD_GIMMICK[wi] ? GIMMICK_INFO[WORLD_GIMMICK[wi]] : null;
    const btns = !open ? '' : list.map((st) => {
      const ok = S.unlocked(st.idx, hard), star = S.starOf(st.idx, hard), rule = st.rule ? RULE_INFO[st.rule] : null;
      const ch = challengeOf(st.idx), chDone = S.chalDone(st.idx, hard);
      return `<button class="stage-btn ${ok ? '' : 'locked'} ${star ? 'cleared' : ''} ${st.bossStage ? 'boss' : ''}" data-act="stage" data-idx="${st.idx}" ${ok ? '' : 'disabled'} type="button">
        <span class="sb-top"><span class="sb-no">${st.label}</span>${st.bossStage ? '<span class="sb-boss">BOSS</span>' : ''}${rule ? `<span class="sb-rule" title="${esc(rule.name)}">${rule.icon}</span>` : ''}</span>
        <span class="sb-name">${ok ? esc(st.name) : '???'}</span>
        <span class="sb-stars">${stars(star)}</span>
        <span class="sb-foot"><span class="sb-rec">${tr`推奨Lv.${S.recLv(st.idx, hard)}`}</span>${ok ? `<span class="sb-chal ${chDone ? 'done' : ''}" title="${esc(ch.text)}">${ch.icon}${chDone ? '✓' : ''}</span>` : ''}</span>
      </button>`;
    }).join('');
    return `<div class="world-card ${reachable ? '' : 'locked'} ${gated ? 'gated' : ''} ${open ? 'open' : ''}">
      <button class="world-head no-icon" data-act="world" data-w="${wi}" type="button" ${reachable ? '' : 'disabled'} style="--wbg:url(${w.img})">
        <span class="wh-num">WORLD ${wi + 1}</span>
        <span class="wh-name">${reachable ? `<i class="ic ic-${ICON_OF[w.emoji.replace(/\ufe0f/g, '')] || ''}"></i>` : '🔒 '}${esc(w.name)}</span>
        <span class="wh-meta">${gateChip}<span class="wh-chip">★ ${cleared}/${maxStar}</span><span class="wh-chip">🎯 ${chal}/${list.length}</span>${gm ? `<span class="wh-chip gm">${gm.icon} ${esc(gm.name)}</span>` : ''}</span>
        <span class="wh-bar"><i style="width:${Math.round(cleared / maxStar * 100)}%"></i></span>
        <span class="wh-arrow">${open ? '▲' : '▼'}</span>
      </button>
      ${open ? `<div class="stage-grid">${btns}</div>${gm ? `<div class="wh-gimmick">${gm.icon} <b>${esc(gm.name)}</b><br>${esc(gm.desc)}</div>` : ''}` : ''}</div>`;
  }).join('') + `<div class="rule-legend">${Object.values(RULE_INFO).map((r) => `<span>${r.icon} ${esc(r.name)}</span>`).join('')}<span><b class="sb-boss">BOSS</b> ${tr('ボス')}</span></div>`;
}
const TOWER_UNLOCK = 4;
function startDaily() {
  const dl = S.dailyInfo();
  UI.modal('result', false); UI.show('battle');
  B.start(dl.idx, false, { mode: 'daily', mod: dl.mod });
}
function startTower() {
  if (!(S.starOf(TOWER_UNLOCK, false) > 0)) { UI.toast('STAGE ' + STAGES[TOWER_UNLOCK].label + tr('をクリアすると遊べるよ！')); return; }
  const run = S.towerRun();
  if (run) {
    $('#twBody').innerHTML = `<p class="tw-lead">${tr`${run.floor}F までのぼった記録があるよ。`}</p>
      <button class="btn play" data-act="towerGo" data-resume="1" type="button">${tr`▶ つづきから（${run.floor}F・HP ${Math.round(run.hp * 100)}%）`}</button>
      <button class="btn gray" data-act="towerGo" data-resume="0" type="button">${tr('はじめから（1F）')}</button>
      <small class="tw-note">${tr('「はじめから」にすると、つづきの記録は消えるよ')}</small>`;
    UI.modal('tower', true);
    return;
  }
  towerGo(false);
}
function towerGo(resume) {
  UI.modal('tower', false);
  if (!resume) S.clearTowerRun();
  UI.modal('result', false); UI.show('battle');
  B.start(0, false, { mode: 'tower', resume: !!resume });
}
function startStage(idx) {
  const hard = S.hard();
  if (!S.unlocked(idx, hard)) {
    const gate = !hard && S.starOf(idx - 1, false) > 0 && !S.gateOpen(idx);
    UI.toast(gate ? tr`前のワールドで★をあと${S.gateNeed(idx) - S.worldStars(STAGES[idx].world - 1, false)}個集めると開くよ` : tr('前のステージをクリアしよう！'));
    return;
  }
  const st = STAGES[idx];
  if (!hard && st && st.no === 1 && (!storyWorldSeen(st.world) || (S.storyRepeat() && UI.introDone !== idx))) {
    markStoryWorld(st.world);
    UI.introDone = idx;
    UI.modal('result', false);
    showStory([worldPage(st.world)], () => startStage(idx));
    return;
  }
  UI.introDone = null;
  UI.modal('result', false);
  UI.show('battle');
  B.start(idx, hard);
}
function canLvUp(id) { return S.lv(id) < S.lvMax(id) && S.fish() >= lvCost(S.lv(id)); }
function canUpMark(id) { return canLvUp(id) || (S.capped(id) && S.mata() >= capCost(S.lvMax(id))); }
function renderTeam() {
  const t = S.team();
  const slotKey = SLOT_DEF[UI.teamSlot].k;
  const focus = UI.teamFocus && S.owns(UI.teamFocus) ? UI.teamFocus : t[slotKey];
  $('#tmSlots').innerHTML = SLOT_DEF.map((d, i) => {
    const id = t[d.k], c = CAT_BY_ID[id];
    return tr`<button class="tm-slot ${i === UI.teamSlot ? 'sel' : ''}" data-act="slot" data-i="${i}" type="button">
      <div class="tm-lab">${d.label}</div>
      <div class="tm-spr">${catSpr(id, '')}</div>
      <div class="tm-nm">${esc(c.name)}</div>
      <div class="tm-lv">Lv.${S.lv(id)}${S.plus(id) ? tr` ＋${S.plus(id)}` : ''}</div>
      <div class="tm-sk">${kitText(c)}・${esc(SKILLS[c.skill].name)}</div>
    </button>`;
  }).join('');
  const hint = SLOT_DEF[UI.teamSlot];
  $('#tmHint').innerHTML = tr`<b>${hint.label}</b>に入れるねこをタップ　<span>${hint.desc}</span>`;
  const c = CAT_BY_ID[focus], lv = S.lv(focus), cost = lvCost(lv), plus = S.plus(focus);
  const max = lv >= LV_MAX, can = S.fish() >= cost;
  $('#tmDetail').innerHTML = tr`
    <div class="td-spr">${catSpr(focus, '')}</div>
    <div class="td-info">
      <div class="td-name">${esc(c.name)} <i>${starsOfCat(c.star)}</i></div>
      <div class="td-lv">Lv.${lv}${max ? tr('（MAX）') : tr`<small class="td-capn">／${S.lvMax(focus)}</small>`}${plus ? tr`　✨限界突破 +${plus}` : ''}</div>
      <div class="td-stats"><span>❤️ HP <b id="tdHp">${S.catHp(focus)}</b></span><span>⚔️ 攻撃 <b id="tdAtk">${S.catAtk(focus)}</b></span></div>
      <div class="td-kit">得意な色：<b>${kitText(c)}</b><small class="kit-why">${KIT_WHY()}</small>スキル「${esc(SKILLS[c.skill].name)}」${esc(SKILLS[c.skill].desc)}</div>
      <div class="td-blurb">${esc(c.blurb)}</div>
    </div>
    ${lvButtons(focus)}`;
  $('#tmDetail .td-kit').insertAdjacentHTML('afterend', leaderHtml(focus, t.leader === focus));
  $('#tmFish').textContent = S.fish();
  $('#tmMata').textContent = S.mata();
  { const tt = S.team(); $('#tmTeamUp').classList.toggle('dim', ![tt.leader, tt.a, tt.b].some(canLvUp)); }
  $('#tmGrid').innerHTML = CATS.map((cat) => {
    const owned = S.owns(cat.id);
    const pos = t.leader === cat.id ? '👑' : t.a === cat.id ? '1' : t.b === cat.id ? '2' : '';
    return `<button class="tm-cat ${owned ? '' : 'locked'} ${cat.id === focus ? 'focus' : ''} ${cat.rare ? 'rare' : ''}" data-act="tmcat" data-id="${cat.id}" type="button">
      ${pos ? `<span class="tm-pos">${pos}</span>` : ''}${owned && canUpMark(cat.id) ? '<span class="tm-up">UP</span>' : ''}
      <div class="tm-cspr">${catSpr(cat.id, owned ? '' : 'silhouette')}</div>
      <div class="tm-cnm">${owned ? esc(cat.name) : tr('？？？')}</div>
      <div class="tm-ccol">${owned ? PIECE_BY_ID[cat.color].emoji + SKILLS[cat.skill].icon : ''}</div>
      <div class="tm-clv">${owned ? 'Lv.' + S.lv(cat.id) : tr('ガチャでGET')}</div>
    </button>`;
  }).join('');
}
function assignCat(id) {
  if (!S.owns(id)) { UI.toast(tr('🎰 ガチャでGETしよう！')); return; }
  const t = S.team(), keys = ['leader', 'a', 'b'], key = keys[UI.teamSlot];
  const other = keys.find((k) => t[k] === id);
  if (other === key) { UI.teamFocus = id; renderTeam(); return; }
  const next = Object.assign({}, t);
  if (other) next[other] = t[key];
  next[key] = id;
  S.setTeam(next);
  UI.teamFocus = id;
  SFX.meow(); renderTeam();
}
function lvPlan(id, n) {
  let l = S.lv(id), f = S.fish(), cost = 0, k = 0;
  const top = S.lvMax(id);
  while (k < n && l < top && f >= lvCost(l)) { f -= lvCost(l); cost += lvCost(l); l++; k++; }
  return { from: S.lv(id), to: l, cost, k };
}
function lvButtons(id) {
  const lv = S.lv(id);
  if (lv >= LV_MAX) return tr('<button class="btn green td-up dim" type="button">レベルMAX！</button>');
  if (S.capped(id)) {
    const cap = S.lvMax(id), cost = capCost(cap), have = S.mata(), short = cost - have;
    if (short <= 0) return tr`<div class="td-cap"><p>いまの上限は <b>Lv.${cap}</b>。🫒またたびの実<b>${cost}個</b>で、Lv.${cap + LV_CAP_STEP}まで上げられるようになるにゃ</p>
      <button class="btn gold" data-act="capBreak" data-id="${id}" type="button">⚡ レベル上限をひらく<small>🫒${cost}個つかう（もっている：${have}個）</small></button></div>`;
    return tr`<div class="td-cap"><p>いまの上限は <b>Lv.${cap}</b>。上限をひらくには🫒またたびの実が<b>あと${short}個</b>いるにゃ（${have} / ${cost}個）</p>
      <small>ステージ・デイリー・タワー・ミッションで手に入るよ</small>
      <button class="btn blue" data-act="buyMata" data-n="${short}" type="button">💎${short * MATA_GEM}で足りない${short}個を買う<small>いま💎${S.gems()}</small></button></div>`;
  }
  const one = lvPlan(id, 1), five = lvPlan(id, 5), all = lvPlan(id, LV_MAX), top = S.lvMax(id);
  if (!one.k) return tr`<div class="td-need">🐟 次のレベルまで、お魚があと<b>${lvCost(lv) - S.fish()}匹</b>（Lv.${lv} → ${lv + 1}：${lvCost(lv)}匹）</div>`;
  const btn = (cls, n, label, sub) => `<button class="btn ${cls}" data-act="lvup" data-id="${id}" data-n="${n}" type="button">${label}<small>${sub}</small></button>`;
  const btns = [btn('green td-up1', 1, tr('＋1'), `🐟${one.cost}`)];
  if (five.k > one.k && five.k < all.k) btns.push(btn('green', 5, tr`＋${five.k}`, `🐟${five.cost}`));
  if (all.k > one.k) btns.push(btn('gold', LV_MAX, tr('できるだけ'), `${tr`Lv.${all.to}まで`} 🐟${all.cost}`));
  return `<div class="td-ups n${btns.length}">${btns.join('')}</div>
    <p class="td-hold">${tr`＋1 は長押しで連続アップ ／ もっているお魚：${S.fish()}匹`}${top < LV_MAX ? '<br>' + tr`Lv.${top}でいったん止まります（🫒またたびの実で上限をひらく）` : ''}</p>`;
}
function levelUp(id, n, quiet) {
  n = Number(n) || 1;
  const from = S.lv(id), hp0 = S.catHp(id), atk0 = S.catAtk(id);
  let k = 0, last = null;
  while (k < n) { last = S.levelUp(id); if (!last.ok) break; k++; }
  if (!k) {
    if (!quiet) {
      UI.toast(last.reason === 'max' ? tr('もうレベルMAXにゃ！') : last.reason === 'cap' ? tr('レベル上限！🫒またたびの実で上限をひらこう') : tr`お魚があと${last.cost - S.fish()}匹たりないにゃ…`);
      SFX.tone(200, 0.12, 'square', 0.04);
    }
    return 0;
  }
  if (quiet) SFX.tone(520 + Math.min(S.lv(id), 50) * 12, 0.06, 'triangle', 0.04); else { SFX.skill(); Native.haptic('success'); }
  renderTeam();
  const box = $('#tmDetail');
  box.querySelectorAll('.lv-float').forEach((e) => e.remove());
  const f = document.createElement('div');
  f.className = 'lv-float';
  f.innerHTML = tr`${k > 1 ? tr`Lv.${from} → Lv.${S.lv(id)}！` : tr('LEVEL UP！')}<br>❤️ +${S.catHp(id) - hp0}　⚔️ +${S.catAtk(id) - atk0}`;
  box.appendChild(f);
  setTimeout(() => f.remove(), 1400);
  if (UI.cur === 'home') renderHome();
  return k;
}
function capBreak(id) {
  const r = S.breakCap(id);
  if (!r.ok) { if (r.reason === 'mata') UI.toast(tr('🫒またたびの実がたりないにゃ…')); return; }
  SFX.skill(); Native.haptic('success');
  renderTeam(); refreshResult();
  UI.toast(tr`⚡ レベル上限が Lv.${r.cap} になった！`, 2000);
}
function buyMata(n) {
  n = Math.max(1, n | 0); const cost = n * MATA_GEM;
  if (S.gems() < cost) { UI.toast(tr`ダイヤがあと${cost - S.gems()}個たりないにゃ…`); SFX.tone(200, 0.12, 'square', 0.04); return; }
  S.addGems(-cost); S.addMata(n); SFX.coin();
  UI.toast(tr`🫒またたびの実を${n}個買ったよ！`, 1800);
  renderTeam();
}
function teamLevelUp() {
  const t = S.team(), ids = [t.leader, t.a, t.b];
  const before = ids.map((id) => S.lv(id));
  let ups = 0;
  for (;;) {
    const cand = ids.filter(canLvUp).sort((a, b) => S.lv(a) - S.lv(b) || lvCost(S.lv(a)) - lvCost(S.lv(b)));
    if (!cand.length) break;
    S.levelUp(cand[0]); ups++;
  }
  if (!ups) { UI.toast(ids.some((id) => S.capped(id)) && !ids.some((id) => S.lv(id) < S.lvMax(id)) ? tr('3匹ともレベル上限！🫒またたびの実で上限をひらこう') : tr('お魚がたりないにゃ…ステージで集めよう！')); SFX.tone(200, 0.12, 'square', 0.04); return; }
  SFX.skill(); Native.haptic('success');
  renderTeam();
  UI.toast(ids.map((id, i) => `${CAT_BY_ID[id].name} Lv.${before[i]}→${S.lv(id)}`).join(tr('　')), 2600);
  if (UI.cur === 'home') renderHome();
}
UI.hold = null;
function stopHold() { if (UI.hold) { clearTimeout(UI.hold.timer); UI.hold = null; } }
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.td-up1');
  if (!b) return;
  stopHold();
  const id = b.dataset.id;
  const h = UI.hold = { id, n: 0, timer: 0 };
  const step = () => {
    if (UI.hold !== h) return;
    if (!levelUp(id, 1, true)) { stopHold(); return; }
    h.n++;
    h.timer = setTimeout(step, Math.max(55, 200 - h.n * 18));
  };
  h.timer = setTimeout(step, 380);
});
['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, stopHold));
function rewardText(r) { return (r.fish ? `🐟${r.fish}` : '') + (r.gems ? `💎${r.gems}` : '') + (r.mata ? ` 🫒${r.mata}` : ''); }
function renderMission() {
  $('#msTabDaily').classList.toggle('on', UI.missionTab === 'daily');
  $('#msTabLife').classList.toggle('on', UI.missionTab === 'life');
  let html = '';
  if (UI.missionTab === 'daily') {
    const d = Quest.daily();
    html = DAILY_QUESTS.map((q) => {
      const p = Math.min(q.target, d.p[q.id] || 0), claimed = !!d.claimed[q.id], done = p >= q.target;
      return missionRow('daily', q.id, q.text, p, q.target, rewardText(q.reward), claimed, done);
    }).join('');
  } else {
    html = LIFE_QUESTS.map((q) => {
      const tier = Quest.lifeTier(q.id), allDone = tier >= q.tiers.length;
      const target = q.tiers[Math.min(tier, q.tiers.length - 1)];
      const prog = Quest.lifeProgress(q.id), p = Math.min(target, prog);
      return missionRow('life', q.id, q.text(target) + (allDone ? '' : tr`　(${tier + 1}/${q.tiers.length})`), allDone ? target : p, target,
        rewardText(q.rewards[Math.min(tier, q.rewards.length - 1)]), allDone, !allDone && prog >= target);
    }).join('');
  }
  $('#msList').innerHTML = html;
  $('#msDailyDot').classList.toggle('on', (() => { const d = Quest.daily(); return DAILY_QUESTS.some((q) => !d.claimed[q.id] && (d.p[q.id] || 0) >= q.target); })());
  $('#msLifeDot').classList.toggle('on', LIFE_QUESTS.some((q) => { const t = Quest.lifeTier(q.id); return t < q.tiers.length && Quest.lifeProgress(q.id) >= q.tiers[t]; }));
}
function missionRow(kind, id, text, p, target, reward, claimed, done) {
  return `<div class="ms-row ${claimed ? 'claimed' : ''}">
    <div class="ms-main"><div class="ms-text">${esc(text)}</div>
      <div class="ms-bar"><i style="width:${Math.round(p / target * 100)}%"></i><b>${p}/${target}</b></div></div>
    <button class="btn ${done && !claimed ? 'gold' : 'gray'} ms-btn" data-act="claim" data-kind="${kind}" data-id="${id}" ${done && !claimed ? '' : 'disabled'} type="button">
      ${claimed ? tr('受取済') : tr`受取<small>${reward}</small>`}
    </button></div>`;
}
function claim(kind, id) {
  const ok = kind === 'daily' ? Quest.claimDaily(id) : Quest.claimLife(id);
  if (ok) { SFX.reward(); UI.toast(tr('ごほうびをうけとったにゃ！')); Native.haptic('success'); }
  renderMission();
  $('#hFish').textContent = S.fish(); $('#hGem').textContent = S.gems();
  $('#missionDot').classList.toggle('on', Quest.hasClaimable());
  $('#dexDot').classList.toggle('on', S.dexClaimable().length > 0);
  renderNewsDot();
  renderRusuBtn();
  renderRankPill();
}
function refreshSound() {
  const any = Bgm.on || SE.on;
  $('#btnBgm').textContent = '⚙️';
  const pb = $('#pmBgm'); if (pb) pb.textContent = Bgm.on ? tr('🔊 BGM：ON') : tr('🔇 BGM：OFF');
  const ps = $('#pmSe'); if (ps) ps.textContent = SE.on ? tr('🔊 効果音：ON') : tr('🔇 効果音：OFF');
  const pk = $('#pmSkc'); if (pk) pk.textContent = S.skillConfirm() ? tr('必殺技の確認：ON') : tr('必殺技の確認：OFF');
  const pg = $('#pmGmi'); if (pg) pg.textContent = S.gimmickTip() ? tr('しかけの説明：ON') : tr('しかけの説明：OFF');
  const row = (act, on, title, sub) => `<button class="snd-row no-icon ${on ? 'on' : ''}" data-act="${act}" type="button">
      <span><b>${title}</b><small>${sub}</small></span><i class="snd-sw" aria-label="${on ? 'ON' : 'OFF'}"></i></button>`;
  const body = $('#sdBody');
  if (body) body.innerHTML = row('bgm', Bgm.on, tr('BGM（音楽）'), tr('ホーム・バトルの曲')) +
    row('seToggle', SE.on, tr('効果音'), tr('ボタン・パズル・ねこの声など')) +
    row('skcToggle', S.skillConfirm(), tr('必殺技の確認'), tr('使う前に、説明と「使う？」を出す')) +
    row('storyToggle', S.storyRepeat(), tr('お話をくり返し見る'), tr('クリアしたワールドでも、1面の前と10面クリアのあとにお話を出す')) +
    row('gmiToggle', S.gimmickTip(), tr('しかけの説明'), tr('パズル中に、あわ・草・ばくだんなどをさわると説明を出す'));
  if (body) body.innerHTML = `<h4 class="st-h">${tr('🔊 サウンド・あそび方')}</h4>` + body.innerHTML + settingsMore();
}
function applyHomeBg() {
  const el = $('.home-bg'); if (!el) return;
  const night = S.homeBg() === 'night';
  el.classList.toggle('night', night);
  const evn = S.event(), ebg = !night && evn && evn.ev.homeBg;
  el.style.backgroundImage = ebg ? `url(${evn.ev.homeBg})` : '';
}
function eventHomeBgOn() { const evn = S.event(); return !!(evn && evn.ev.homeBg && S.homeBg() !== 'night'); }
function showThanks(it, got) {
  $('#tyBody').innerHTML = `<img class="ty-img" src="supporter_thanks.jpg" alt="">
    <div class="ty-title puffy">${tr('ありがとうにゃ！')}</div>
    <p class="ty-msg">${tr('応援してくれて、ほんとうにありがとう！ねこたちも大よろこびだよ。')}</p>
    <div class="ty-got">${got}</div>
    ${it.kind === 'adfree' ? `<p class="ty-msg small">${tr('🌙 特別な背景「夜のお祭り」が選べるようになったよ（⚙️ 設定から）')}</p>` : ''}
    <button class="btn play" data-act="closeModal" data-m="thanks" type="button">${tr('OK')}</button>`;
  UI.modal('thanks', true);
}
function settingsMore() {
  const link = (act, label, extra) => `<button class="st-link" data-act="${act}" ${extra || ''} type="button">${label}</button>`;
  return `<h4 class="st-h">🌐 Language</h4>
    <div class="st-langs">${LANGS.map(([k, n]) => `<button class="${LANG === k ? 'on' : ''}" data-act="setLang" data-lang="${k}" type="button">${n}</button>`).join('')}</div>
    <h4 class="st-h">${tr('🌙 ホームの背景')}</h4>
    <div class="st-langs">
      <button class="${S.homeBg() === 'day' ? 'on' : ''}" data-act="homeBg" data-bg="day" type="button">${tr('☀ ふつう')}</button>
      <button class="${S.homeBg() === 'night' ? 'on' : ''} ${S.adFree() ? '' : 'locked'}" data-act="homeBg" data-bg="night" type="button">${S.adFree() ? '' : '🔒 '}${tr('🌙 夜のお祭り')}</button>
    </div>
    ${S.adFree() ? '' : `<small class="st-note">${tr('「夜のお祭り」は、広告カット＆スターター特典を買うと選べるよ')}</small>`}
    <h4 class="st-h">${tr('☁️ セーブデータ（iCloud）')}</h4>
    <div class="st-cloud" id="stCloud">${cloudInfoHtml()}</div>
    <h4 class="st-h">${tr('📖 サポート')}</h4>
    <div class="st-links">
      ${link('help', tr('❓ あそびかた'))}
      ${link('doc', tr('💬 よくある質問'), 'data-doc="faq"')}
      ${link('doc', tr('✉️ お問い合わせ'), 'data-doc="contact"')}
      ${link('doc', tr('📄 利用規約'), 'data-doc="terms"')}
      ${link('doc', tr('🔒 プライバシーポリシー'), 'data-doc="privacy"')}
      ${Native.caps.privacy ? link('adPrivacy', tr('🔒 広告のプライバシー設定')) : ''}
      ${link('restore', tr('🔄 購入を復元'))}
    </div>
    <p class="st-ver">${tr('むぎゅねこパズル')} ${tr`バージョン ${Native.caps.version || '1.0'}`}</p>`;
}
function cloudInfoHtml() {
  if (!Native.app()) return `<small>${tr('アプリ版で使えるよ')}</small>`;
  const ci = UI.cloudInfo;
  if (!ci) return `<small>${tr('確認しています…')}</small>`;
  let map = null; try { map = typeof ci.json === 'string' ? JSON.parse(ci.json) : null; } catch (e) { map = null; }
  const st = map ? Cloud.sum(map) : null;
  const when = ci.at > 0 ? new Date(ci.at * 1000) : null;
  const pad = (n) => String(n).padStart(2, '0');
  const at = when ? tr`${when.getMonth() + 1}月${when.getDate()}日 ${pad(when.getHours())}:${pad(when.getMinutes())}` : '';
  return `<div class="st-row"><span>iCloud</span><b class="${ci.available ? 'ok' : 'ng'}">${ci.available ? tr('✅ 使えます') : tr('⚠️ 確認できません')}</b></div>
    ${ci.available ? `<div class="st-row"><span>${tr('保存したデータ')}</span><b>${st ? tr`ランク${st.rank}・${st.stages}面・ねこ${st.cats}匹` : tr('まだありません')}</b></div>
    ${at ? `<div class="st-row"><span>${tr('最後に保存')}</span><b>${at}</b></div>` : ''}` : ''}
    <small>${ci.available ? tr('同じ Apple ID の iPhone なら、アプリを消しても・機種を変えても続きから遊べます。') : tr('iPhone の「設定」で iCloud にサインインしているか確かめてね。サインインしていないと、アプリを消したときにデータが消えます。')}</small>
    <button class="btn gray sm" data-act="cloudCheck" type="button">${tr('🔄 もう一度確認する')}</button>`;
}
Native.on.cloudInfo = (ev) => { UI.cloudInfo = ev; const el = $('#stCloud'); if (el) el.innerHTML = cloudInfoHtml(); return true; };
function openDoc(key) {
  const d = DOCS[key] || {};
  const titles = { faq: tr('💬 よくある質問'), contact: tr('✉️ お問い合わせ'), terms: tr('📄 利用規約'), privacy: tr('🔒 プライバシーポリシー') };
  $('#docTitle').textContent = titles[key] || '';
  let html = d[LANG] || d.en || d.ja || '';
  if (key === 'contact' && APP_INFO.form) {
    html += `<div class="doc-btns"><button class="btn play" data-act="openForm" type="button">${tr('📝 お問い合わせフォームを開く')}</button></div>`;
  }
  if (key === 'contact' && APP_INFO.email) {
    html += `<div class="doc-btns"><button class="btn play" data-act="mailUs" type="button">${tr('✉️ メールアプリで書く')}</button>
      <button class="btn gray sm" data-act="copyMail" type="button">${tr('📋 アドレスをコピー')}</button></div>`;
  }
  $('#docBody').innerHTML = html; $('#docBody').scrollTop = 0;
  $('#docBody').querySelectorAll('a[href^="https://"]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    if (Native.app()) Native.post({ type: 'open', url: a.href }); else window.open(a.href, '_blank');
  }));
  UI.modal('doc', true);
}
function mailUs() {
  const c = Native.caps;
  const body = tr`（ここに内容を書いてください）\n\n----\nアプリ：${c.version || '?'}\niOS：${c.ios || '?'}\n機種：${c.model || '?'}\n言語：${LANG}`;
  Native.post({ type: 'open', url: `mailto:${APP_INFO.email}?subject=${encodeURIComponent(tr('むぎゅねこパズル お問い合わせ'))}&body=${encodeURIComponent(body)}` });
}
function renderGacha() {
  const rare = UI.gaKind !== 'normal';
  $('#gaFish').textContent = S.fish();
  $('#gaGem').textContent = S.gems();
  $('#screen-gacha').classList.toggle('ga-normal', !rare);
  $('#gaTabRare').classList.toggle('on', rare);
  $('#gaTabNormal').classList.toggle('on', !rare);
  $('#gaTitle').textContent = rare ? tr('🎰 レアガチャ') : tr('🐟 ノーマルガチャ');
  const left = Math.max(1, PITY_AT - S.pity());
  $('#gaPity').innerHTML = rare ? tr`あと<b>${left}</b>回で★3以上確定！` : tr('お魚で気軽に回せるガチャ（★1〜★3）');
  $('#gaRareBtns').style.display = rare ? '' : 'none';
  $('#gaNormalBtns').style.display = rare ? 'none' : '';
  $('#gaSpinFish').classList.toggle('dim', S.fish() < GACHA_FISH);
  $('#gaSpinFish10').classList.toggle('dim', S.fish() < GACHA_FISH * 10);
  $('#gaSpinGem').classList.toggle('dim', S.gems() < GACHA_GEM);
  $('#gaSpin10').classList.toggle('dim', S.gems() < GACHA10_GEM);
  $('#gaMachine').innerHTML = `<img class="ga-mimg" src="${rare ? 'gacha_rare.png' : 'gacha_normal.png'}" alt="">`;
  $('#gaCapsule').className = 'ga-capsule';
  $('#gaCapsule').innerHTML = '';
  const evn = S.event(), pick = evn && evn.ev.pickup;
  $('#gaPickup').innerHTML = pick ? tr`${evn.ev.emoji} ${esc(evn.ev.name)} ピックアップ中！ ${pick.map((id) => esc(CAT_BY_ID[id].name)).join(tr('・'))} の確率${evn.ev.pickupMul}倍（あと${evn.daysLeft}日）` : '';
  $('#gaPickup').style.display = pick && rare ? '' : 'none';
  const adLeft = S.adGachaLeft(), adOk = Native.adAvailable();
  $('#gaSpinAd').style.display = adOk && rare ? '' : 'none';
  $('#gaSpinAd').classList.toggle('dim', adLeft <= 0);
  $('#gaSpinAd').innerHTML = `${S.adFree() ? '🎟' : '📺'} ${S.adFree() ? tr('無料で回す') : tr('広告を見て無料で回す')}<small>${S.adFree() ? tr`今日あと${adLeft}回` : tr`広告1本で1回 ・ 今日あと${adLeft}回`}</small>`;
  const table = gachaTable(rare ? 'rare' : 'normal');
  const tot = table.reduce((a, x) => a + x.w, 0);
  const pct = (w) => (Math.round(w / tot * 1000) / 10).toFixed(1) + '%';
  const byStar = {};
  table.forEach((x) => { const st = CAT_BY_ID[x.id].star; byStar[st] = (byStar[st] || 0) + x.w; });
  const head = Object.keys(byStar).sort((a, b) => b - a).map((st) => `<span class="${st >= 3 ? 'rare' : ''}"><b>★${st}</b> ${pct(byStar[st])}</span>`).join('');
  $('#gaRates').innerHTML = tr`<div class="ga-rates-title">提供割合</div><div class="ga-rates-row">${head}</div>` +
    `<div class="ga-same">${rare ? tr('ダイヤ・広告で回せる。★3以上が出やすく、★4はここだけ！ 10回で★3以上確定') : tr('★4は出ないけど、お魚で何回でも回せる。仲間集めや限界突破に')}</div>` +
    `<button class="ga-rates-more" data-act="openRates" type="button">${tr('📋 ねこごとの提供割合を見る')}</button>`;
  $('#rtBody').innerHTML = [4, 3, 2, 1].map((st) => {
    const list = table.filter((x) => CAT_BY_ID[x.id].star === st);
    if (!list.length) return '';
    return `<h4 class="rt-h r${st}">${'★'.repeat(st)}<span>${tr`合計 ${pct(byStar[st] || 0)}`}</span></h4><div class="rt-grid">${list.map((x) => {
      const c = CAT_BY_ID[x.id];
      return `<div class="rt-cat"><div class="rt-spr">${catSpr(c.id, '')}</div><span>${esc(c.name)}</span><b>${pct(x.w)}</b></div>`;
    }).join('')}</div>`;
  }).join('') +
    (rare ? tr`<p class="rt-note">${PITY_AT}回目までに★3以上が出ないときは、${PITY_AT}回目が★3以上確定（★3以上の猫だけで、上の割合の比で抽選）。同じ猫は限界突破（+${PLUS_MAX}まで）、上限ならお返し（★1 🐟${DUPE_REWARD[1].fish}・★2 🐟${DUPE_REWARD[2].fish}・★3 💎${DUPE_REWARD[3].gems}＋🫒${DUPE_REWARD[3].mata}・★4 💎${DUPE_REWARD[4].gems}＋🫒${DUPE_REWARD[4].mata}）</p>`
      : tr`<p class="rt-note">ノーマルガチャには★3以上の確定はありません。同じ猫は限界突破（+${PLUS_MAX}まで）、上限ならお返し（★1 🐟${DUPE_REWARD[1].fish}・★2 🐟${DUPE_REWARD[2].fish}・★3 💎${DUPE_REWARD[3].gems}＋🫒${DUPE_REWARD[3].mata}）</p>`);
}
function gachaTable(kind) {
  if (kind === 'normal') return NORMAL_TABLE;
  const evn = S.event();
  if (!evn || !evn.ev.pickup) return GACHA_TABLE;
  return GACHA_TABLE.map((x) => (evn.ev.pickup.indexOf(x.id) >= 0 ? { id: x.id, w: x.w * evn.ev.pickupMul } : x));
}
function rollPrize(minStar, kind) {
  const pool = gachaTable(kind).filter((x) => CAT_BY_ID[x.id].star >= (minStar || 0));
  let total = pool.reduce((a, x) => a + x.w, 0), r = Math.random() * total;
  for (const x of pool) { r -= x.w; if (r <= 0) return x.id; }
  return pool[pool.length - 1].id;
}
const GACHA10_GEM = GACHA_GEM * 9;
function gaWait(ms) {
  if (UI.gaSkip) return Promise.resolve();
  return new Promise((res) => { UI.gaWake = res; setTimeout(res, ms); });
}
function gaSkip() { UI.gaSkip = true; if (UI.gaWake) UI.gaWake(); }
function pullOne(minStar, kind) {
  let prize = rollPrize(minStar, kind);
  if (kind !== 'normal') {
    const pity = S.pity();
    if (pity + 1 >= PITY_AT && CAT_BY_ID[prize].star < 3) prize = rollPrize(3);
    S.setPity(CAT_BY_ID[prize].star >= 3 ? 0 : pity + 1);
  }
  const got = S.giveCat(prize);
  return { id: prize, star: CAT_BY_ID[prize].star, got };
}
function payGacha(kind) {
  if (kind === 'fish10') {
    if (S.fish() < GACHA_FISH * 10) { SFX.tone(200, 0.12, 'square', 0.04); UI.toast(tr`🐟お魚が${GACHA_FISH * 10}匹いるにゃ…`); return false; }
    S.addFish(-GACHA_FISH * 10); return true;
  }
  if (kind === 'gem10') {
    if (S.gems() < GACHA10_GEM) { SFX.tone(200, 0.12, 'square', 0.04); UI.toast(tr`💎ダイヤが${GACHA10_GEM}個いるにゃ…ショップをのぞいてみる？`); openShop(); return false; }
    S.addGems(-GACHA10_GEM); return true;
  }
  const useFish = kind === 'fish';
  if (useFish ? S.fish() < GACHA_FISH : S.gems() < GACHA_GEM) {
    SFX.tone(200, 0.12, 'square', 0.04);
    if (useFish) UI.toast(tr('🐟お魚がたりないにゃ…')); else { UI.toast(tr('💎ダイヤがたりないにゃ…ショップをのぞいてみる？')); openShop(); }
    return false;
  }
  if (useFish) S.addFish(-GACHA_FISH); else S.addGems(-GACHA_GEM);
  return true;
}
async function gachaShow(best) {
  const machine = $('#gaMachine'), cap = $('#gaCapsule'), fl = $('#gaFlash'), rays = $('#gaRays');
  $('#gaSkipBtn').classList.add('show');
  machine.classList.add('rolling'); SFX.gachaSpin(); Native.haptic('light');
  await gaWait(1000);
  machine.classList.remove('rolling');
  const fake = best >= 3 && Math.random() < 0.4 ? best - 1 : best;
  cap.innerHTML = spr('gacha', 'cap' + fake, '');
  cap.className = 'ga-capsule drop r' + fake;
  Native.haptic('heavy'); SFX.tone(330, 0.12, 'triangle', 0.06);
  await gaWait(750);
  cap.className = 'ga-capsule wobble r' + fake;
  await gaWait(fake !== best ? 900 : 550);
  if (fake !== best) {
    fl.className = 'ga-flash on r' + best;
    cap.innerHTML = spr('gacha', 'cap' + best, '');
    cap.className = 'ga-capsule upgrade r' + best;
    SFX.make(); Native.haptic('heavy');
    if (!UI.gaSkip) UI.toast(best >= 4 ? tr('！？　虹色に変わった！') : tr('！？　金色に変わった！'), 1200);
    await gaWait(900);
  }
  if (best >= 3) {
    $('#screen-gacha').classList.add('ga-dark');
    rays.className = 'ga-rays on r' + best;
    SFX.tone(220, 0.5, 'sine', 0.06, 440);
    await gaWait(best >= 4 ? 1100 : 750);
  }
  cap.innerHTML = spr('gacha', 'capOpen', '');
  cap.className = 'ga-capsule open r' + best;
  fl.className = 'ga-flash on r' + best;
  SFX.gachaOpen(); Native.haptic('success');
  await gaWait(500);
}
function gachaReset() {
  $('#screen-gacha').classList.remove('ga-dark');
  $('#gaRays').className = 'ga-rays';
  $('#gaFlash').className = 'ga-flash';
  $('#gaSkipBtn').classList.remove('show');
  UI.gaSkip = false; UI.gaWake = null;
}
async function gachaSpin(kind) {
  if (UI.busy) return;
  if (kind === 'ad') {
    if (S.adGachaLeft() <= 0) { UI.toast(tr('今日の無料ガチャはおしまい。また明日ね！')); return; }
    UI.busy = true;
    const ok = await Native.ad('gacha');
    if (!ok) { UI.busy = false; UI.toast(tr('広告を読み込めなかったにゃ…少しあとで試してね')); return; }
    S.useAdGacha();
  } else {
    if (!payGacha(kind)) return;
    UI.busy = true;
  }
  UI.gaSkip = false;
  try { await gachaOneShow(kind); } catch (e) { console.error(e); } finally { gachaReset(); UI.busy = false; }
}
async function gachaOneShow(kind) {
  const r = pullOne(0, kind === 'fish' ? 'normal' : 'rare');
  const got = r.got, cat = CAT_BY_ID[r.id], isNew = !!got.isNew;
  Track.ev('gacha', { kind, star: cat.star, cat: r.id });
  $('#gaFish').textContent = S.fish(); $('#gaGem').textContent = S.gems();
  await gachaShow(cat.star);
  $('#grSprite').innerHTML = catSpr(r.id, '');
  $('#grStars').innerHTML = [...Array(cat.star)].map((_, i) => `<span style="animation-delay:${0.25 + i * 0.18}s">★</span>`).join('');
  $('#grName').textContent = cat.name;
  $('#grNote').innerHTML = esc(got.note) + (got.sub ? `<small>${esc(got.sub)}</small>` : '') + tr`<small>得意な色 ${kitText(cat)}・スキル「${esc(SKILLS[cat.skill].name)}」</small><small>${esc(SKILLS[cat.skill].desc)}</small>`;
  $('#gaResult').className = `ga-result show r${cat.star}${isNew ? ' new' : ''}`;
  UI.lastGacha = { id: r.id, isNew };
  if (cat.star >= 3) SFX.win();
}
async function gacha10(kind) {
  kind = kind === 'fish10' ? 'fish10' : 'gem10';
  if (UI.busy) return;
  if (!payGacha(kind)) return;
  UI.busy = true; UI.gaSkip = false;
  try { await gacha10Show(kind); } catch (e) { console.error(e); } finally { gachaReset(); UI.busy = false; }
}
async function gacha10Show(kind) {
  const list = [], normal = kind === 'fish10';
  for (let i = 0; i < 10; i++) list.push(normal ? pullOne(0, 'normal') : pullOne(i === 9 && !list.some((x) => x.star >= 3) ? 3 : 0, 'rare'));
  list.forEach((x) => Track.ev('gacha', { kind, star: x.star, cat: x.id }));
  $('#gaFish').textContent = S.fish(); $('#gaGem').textContent = S.gems();
  const best = Math.max(...list.map((x) => x.star));
  await gachaShow(best);
  $('#g10Grid').innerHTML = list.map((x, i) => {
    const c = CAT_BY_ID[x.id];
    return `<div class="g10-cell r${c.star}" style="animation-delay:${i * 0.08}s">
      ${x.got.isNew ? '<i class="g10-new">NEW</i>' : ''}<div class="g10-spr">${catSpr(x.id, '')}</div>
      <b>${starsOfCat(c.star)}</b><span>${esc(c.name)}</span></div>`;
  }).join('');
  $('#ga10').className = 'ga-result ga10 show';
  UI.lastGacha = { id: list.slice().sort((a, b) => b.star - a.star)[0].id, isNew: list.some((x) => x.got.isNew) };
  if (best >= 3) SFX.win();
}
UI.showResult = function (res) {
  if (!res.refresh && res.exp === undefined) { res.exp = battleExp(res); res.rankUps = S.addRankExp(res.exp); }
  UI.lastResult = res;
  if (res.mode === 'event') showEventResult(res); else showResultBase(res);
  if (!res.refresh && res.win && (!res.mode || res.mode === 'story') && String(Store.get(KEY.review, '')) !== WHATS_NEW.ver
      && STAGES.filter((x, i) => S.starOf(i, false) > 0).length >= REVIEW_AFTER) {
    Store.set(KEY.review, WHATS_NEW.ver);
    setTimeout(() => Native.post({ type: 'review' }), 1800);
  }
  const st = $('#rsBody .rs-stats');
  if (res.mata && st) st.insertAdjacentHTML('afterend', tr`<div class="rs-mata">🫒 またたびの実 <b>+${res.mata}</b>　<small>（もっている：${S.mata()}個）</small></div>`);
  if (res.exp && st) {
    const ri = S.rankInfo();
    st.insertAdjacentHTML('afterend', `<div class="rs-rank"><span>${tr`🏆 ランク<b>${ri.rank}</b>`}</span><i class="rk-bar"><i style="width:${ri.max ? 100 : Math.round(ri.into / ri.need * 100)}%"></i></i><span>${tr`EXP +${res.exp}`}</span></div>`);
  }
  const storyAfter = !res.refresh && res.win && (!res.mode || res.mode === 'story') && !res.hard && (res.prev === 0 || S.storyRepeat()) && STAGES[res.idx] && STAGES[res.idx].no === 10;
  const ups = res.rankUps && res.rankUps.length && !res.refresh ? res.rankUps : null;
  if (storyAfter) setTimeout(() => showStory(afterPages(STAGES[res.idx].world), () => { if (ups) showRankUp(ups); }), 900);
  else if (ups) setTimeout(() => showRankUp(ups), 900);
  addAdButtons(res);
  if (res.win && res.mode !== 'tower' && !res.refresh) maybeAskNotify();
};
function refreshResult() {
  const res = UI.lastResult;
  if (!res || !$('#modal-result').classList.contains('show')) return;
  res.refresh = true;
  UI.showResult(res);
}
function showResultBase(res) {
  const win = res.win;
  const leaderId = S.team().leader, lead = CAT_BY_ID[leaderId], lv = S.lv(leaderId), need = lvCost(lv) - S.fish();
  const capped = S.capped(leaderId), capNeed = capped ? capCost(S.lvMax(leaderId)) - S.mata() : 0;
  const go = capped ? capNeed <= 0 : need <= 0 && lv < LV_MAX;
  const hint = lv >= LV_MAX ? tr`💡 ${esc(lead.name)}はレベルMAXにゃ！`
    : capped ? (capNeed <= 0 ? tr`✨ ［${esc(lead.name)}］のレベル上限をひらけるにゃ！` : tr`💡 ［${esc(lead.name)}］はレベル上限。🫒またたびの実をあと${capNeed}個集めよう`)
    : need <= 0 ? tr`✨ 今すぐ［${esc(lead.name)}］をLvアップできるにゃ！`
      : tr`💡 あとお魚${need}匹で［${esc(lead.name)}］がLvアップ！`;
  const hpPct = Math.round(res.hpPct * 100);
  const cond = (ok, text) => `<div class="rs-cond ${ok ? 'ok' : ''}"><span>${ok ? '★' : '☆'}</span>${text}</div>`;
  const nextIdx = res.idx + 1;
  const canNext = (!res.mode || res.mode === 'story') && win && nextIdx < STAGES.length && S.unlocked(nextIdx, res.hard);
  const gateMsg = (!res.mode || res.mode === 'story') && win && !res.hard && nextIdx < STAGES.length && !canNext && !S.gateOpen(nextIdx)
    ? `<div class="rs-gate">${tr`🔒 次のワールドは、このワールドで★を${S.gateNeed(nextIdx)}個集めると開くよ（いま★${S.worldStars(STAGES[nextIdx].world - 1, false)}）`}<small>${tr('★は「10ターン以内」「HP半分以上」で勝つと増えるよ')}</small></div>` : '';
  UI.lastResult = res;
  const hintHtml = tr`<div class="snap-tag">#むぎゅねこパズル</div><div class="rs-hint no-snap ${go ? 'go' : ''}" ${go ? 'data-act="openTeam"' : ''}>${hint}</div>`;
  const statsHtml = tr`<div class="rs-stats">
      <div><i>✨</i><span>最大チェイン数</span><b>${res.maxChain}</b></div>
      <div><i>💥</i><span>ボム爆発数</span><b>${res.bombs}</b></div>
      <div class="rs-fishcell"><i>🐟</i><span>獲得お魚</span><b>${fishShown(res)}</b></div>
    </div>`;
  const shareBtn = tr`<button class="btn green" data-act="shareResult" type="button"><i>📤</i>シェア</button>`;
  if (res.mode === 'tower') {
    $('#rsBody').innerHTML = tr`
    <div class="rs-title puffy ${res.newBest ? 'win' : 'lose'}">${res.newBest ? tr('自己ベスト更新！') : tr('タワー終了')}</div>
    <div class="rs-sub">🗼 むぎゅタワー</div>
    <div class="rs-floor"><b>${res.floor}</b>F まで到達！<small>自己ベスト ${res.best}F</small></div>
    ${res.gems ? tr`<div class="rs-bonus"><span class="gem">💎+${res.gems}　到達ボーナス！</span></div>` : ''}
    ${statsHtml}${hintHtml}
    <div class="rs-btns no-snap">
      <button class="btn gold" data-act="continue" type="button">💎${CONTINUE_GEMS}でコンティニュー<small>HP全回復でこの階から（いま💎${S.gems()}）</small></button>
      <div class="rs-row">
        <button class="btn blue" data-act="retry" type="button"><i>🔄</i>1Fから</button>
        ${shareBtn}
        <button class="btn gray" data-act="go" data-to="stages" type="button"><i>🗺</i>ステージ</button>
        <button class="btn gray" data-act="go" data-to="home" type="button"><i>🏠</i>ホーム</button>
      </div>
    </div>`;
    UI.modal('result', true);
    return;
  }
  if (res.mode === 'daily') {
    $('#rsBody').innerHTML = tr`
    <div class="rs-title puffy ${win ? 'win' : 'lose'}">${win ? 'DAILY CLEAR!!' : tr('ざんねん…')}</div>
    <div class="rs-sub">📅 今日のデイリー「${esc(res.mod.name)}」</div>
    ${win ? tr`<div class="rs-bonus">${res.gems ? tr`<span class="gem">💎+${res.gems}　今日のデイリー報酬！</span>` : tr('<span>今日のダイヤは受け取りずみ（お魚はもらえるよ）</span>')}
      <span>🔥${res.streak}連勝中</span></div>` : tr`<div class="rs-lose">ねこたちのHPがなくなっちゃった…<br>ダイヤでコンティニューもできるにゃ</div>`}
    ${statsHtml}${hintHtml}
    <div class="rs-btns no-snap">
      ${win ? '' : tr`<button class="btn gold" data-act="continue" type="button">💎${CONTINUE_GEMS}でコンティニュー<small>HP全回復（いま💎${S.gems()}）</small></button>`}
      <div class="rs-row">
        <button class="btn blue" data-act="retry" type="button"><i>🔄</i>もういちど</button>
        ${win ? shareBtn : ''}
        <button class="btn gray" data-act="go" data-to="stages" type="button"><i>🗺</i>ステージ</button>
        <button class="btn gray" data-act="go" data-to="home" type="button"><i>🏠</i>ホーム</button>
      </div>
    </div>`;
    UI.modal('result', true);
    if (win && !res.refresh) setTimeout(() => SFX.coin(), 300);
    return;
  }
  $('#rsBody').innerHTML = tr`
    <div class="rs-title puffy ${win ? 'win' : 'lose'}">${win ? 'STAGE CLEAR!!' : tr('ざんねん…')}</div>
    <div class="rs-sub">STAGE ${STAGES[res.idx].label} ${esc(STAGES[res.idx].name)}${res.hard ? tr('（ハード）') : ''}</div>
    ${win ? `<div class="rs-stars">${[0, 1, 2].map((i) => `<span class="${i < res.stars ? 'on' : ''}" style="animation-delay:${0.15 + i * 0.25}s">★</span>`).join('')}</div>
    <div class="rs-conds">
      ${cond(true, tr('クリア達成！'))}
      ${cond(res.turns <= 10, tr`10ターン以内にクリア（いま${res.turns}ターン）`)}
      ${cond(res.hpPct >= 0.5, tr`残りHP50%以上（いま${hpPct}%）`)}
      ${res.chal ? tr`<div class="rs-cond chal ${res.chal.ok ? 'ok' : ''}"><span>🎯</span>チャレンジ：${esc(res.chal.text)}<b>${res.chal.ok ? (res.chal.gems ? tr`達成！💎+${res.chal.gems}` : tr('達成！')) : (res.chal.already ? tr('達成ずみ') : tr('まだ'))}</b></div>` : ''}
    </div>` : `<div class="rs-lose">${res.reason === 'turns' ? tr('ターンがなくなっちゃった…<br>コンティニューすると+5ターン') : tr('ねこたちのHPがなくなっちゃった…<br>ダイヤでコンティニューもできるにゃ')}</div>`}
    <div class="rs-stats">
      <div><i>✨</i><span>最大チェイン数</span><b>${res.maxChain}</b></div>
      <div><i>💥</i><span>ボム爆発数</span><b>${res.bombs}</b></div>
      <div class="rs-fishcell"><i>🐟</i><span>獲得お魚</span><b>${fishShown(res)}</b></div>
    </div>
    ${win ? tr`<div class="rs-bonus">
      ${res.firstStar3 ? tr`<span class="gem">💎+${res.gems}　初★3ボーナス！</span>` : ''}
      <span>🔥${res.streak}連勝中${res.streak >= 2 ? tr('（次のバトルはボムつきスタート！）') : ''}</span></div>` : ''}
    ${hintHtml}
    <div class="rs-btns no-snap">
      ${win ? (canNext ? tr`<button class="btn play" data-act="stage" data-idx="${nextIdx}" type="button">▶ 次のステージへ</button>` : gateMsg)
    : tr`<button class="btn gold" data-act="continue" type="button">💎${CONTINUE_GEMS}でコンティニュー<small>HP全回復（いま💎${S.gems()}）</small></button>`}
      <div class="rs-row">
        <button class="btn blue" data-act="retry" type="button"><i>🔄</i>もういちど</button>
        ${win ? shareBtn : ''}
        <button class="btn gray" data-act="go" data-to="stages" type="button"><i>🗺</i>ステージ</button>
        <button class="btn gray" data-act="go" data-to="home" type="button"><i>🏠</i>ホーム</button>
      </div>
    </div>`;
  UI.modal('result', true);
  if (win && !res.refresh) setTimeout(() => SFX.coin(), 300);
}
function showEventResult(res) {
  const ev = res.ev, it = ev.item;
  $('#rsBody').innerHTML = tr`
    <div class="rs-title puffy win">EVENT CLEAR!!</div>
    <div class="rs-sub">${ev.emoji} ${esc(ev.stageName)}</div>
    <div class="rs-stars">${[0, 1, 2].map((i) => `<span class="${i < res.stars ? 'on' : ''}" style="animation-delay:${0.15 + i * 0.25}s">★</span>`).join('')}</div>
    <div class="rs-floor"><b>${it.emoji}+${res.candy}</b><small>${esc(it.name)} いま${res.candyTotal}個${res.stars < 3 ? tr`（★3なら+${ev.candyStar3}個）` : ''}</small></div>
    <div class="rs-stats">
      <div><i>✨</i><span>最大チェイン数</span><b>${res.maxChain}</b></div>
      <div><i>💥</i><span>ボム爆発数</span><b>${res.bombs}</b></div>
      <div class="rs-fishcell"><i>🐟</i><span>獲得お魚</span><b>${fishShown(res)}</b></div>
    </div>
    <div class="snap-tag">#むぎゅねこパズル</div>
    <div class="rs-btns no-snap">
      <button class="btn play" data-act="openEvent" type="button">${it.emoji} ${esc(it.name)}を交換する</button>
      <div class="rs-row">
        <button class="btn blue" data-act="retry" type="button"><i>🔄</i>もういちど</button>
        <button class="btn green" data-act="shareResult" type="button"><i>📤</i>シェア</button>
        <button class="btn gray" data-act="go" data-to="stages" type="button"><i>🗺</i>ステージ</button>
        <button class="btn gray" data-act="go" data-to="home" type="button"><i>🏠</i>ホーム</button>
      </div>
    </div>`;
  if (res.stage) $('#rsBody .rs-sub').insertAdjacentHTML('beforeend', `<small> ― ${esc(res.stage.name)}</small>`);
  if (res.gems) $('#rsBody .rs-floor').insertAdjacentHTML('afterend', `<div class="rs-first">${tr('🎉 はじめてクリア！')} 💎+${res.gems}</div>`);
  UI.modal('result', true);
  if (!res.refresh) setTimeout(() => SFX.coin(), 300);
}
function fishShown(res) { return res.adDoubled ? tr`${res.fish * 2}<small>（2倍）</small>` : String(res.fish); }
function x2Note(res, auto) {
  return `<div class="rs-x2">${auto ? tr('🎟 広告カット特典でお魚2倍！') : tr('✅ お魚2倍にしたよ！')}<small>${tr`🐟${res.fish} → 合計🐟${res.fish * 2}（+${res.fish}）`}</small></div>`;
}
function addAdButtons(res) {
  const box = $('#rsBody .rs-btns');
  if (!box || !Native.adAvailable()) return;
  const lead = S.adFree() ? '🎟' : '📺';
  let html = '';
  if (res.win && res.fish > 0 && !res.adDoubled && S.adFree()) {
    res.adDoubled = true; res.autoDoubled = true;
    S.addFish(res.fish);
  }
  if (res.win && res.fish > 0 && res.adDoubled) { html = x2Note(res, res.autoDoubled); const c = $('#rsBody .rs-fishcell b'); if (c) c.innerHTML = fishShown(res); }
  else if (res.win && res.fish > 0) html = tr`<button class="btn ad" data-act="adDouble" type="button">${lead} ${S.adFree() ? '' : tr('広告を見て')}お魚2倍！<small>さらに🐟+${res.fish}</small></button>`;
  else if (!res.win && !B.adContinued) html = tr`<button class="btn ad" data-act="adContinue" type="button">${lead} ${S.adFree() ? '' : tr('広告を見て')}無料コンティニュー<small>HP全回復（1バトル1回）</small></button>`;
  if (html) box.insertAdjacentHTML('afterbegin', html);
}
async function adDouble(el) {
  const res = UI.lastResult;
  if (!res || res.adDoubled) return;
  el.disabled = true;
  const ok = await Native.ad('double');
  if (!ok) { el.disabled = false; UI.toast(tr('広告を読み込めなかったにゃ…')); return; }
  res.adDoubled = true;
  S.addFish(res.fish);
  el.outerHTML = x2Note(res, false);
  const c = $('#rsBody .rs-fishcell b'); if (c) c.innerHTML = fishShown(res);
  SFX.coin(); Native.haptic('success');
}
async function adContinue(el) {
  if (B.adContinued) return;
  el.disabled = true;
  const ok = await Native.ad('continue');
  if (!ok) { el.disabled = false; UI.toast(tr('広告を読み込めなかったにゃ…')); return; }
  if (B.continueBattle(true)) { UI.modal('result', false); UI.toast(tr('HP全回復！がんばるにゃ！')); }
}
const SHARE_TAG = tr('#むぎゅねこパズル');
function shareText() {
  const r = UI.lastResult;
  if (!r) return SHARE_TAG;
  if (r.mode === 'tower') return tr`むぎゅタワーで${r.floor}Fまでのぼったよ！（自己ベスト${r.best}F）🗼 ${SHARE_TAG}`;
  if (r.mode === 'event') return tr`${r.ev.emoji}${r.ev.name}で${r.ev.item.emoji}${r.ev.item.name}を${r.candyTotal}個あつめたよ！ ${SHARE_TAG}`;
  if (r.mode === 'daily') return tr`今日のデイリー「${r.mod.name}」をクリア！最大${r.maxChain}チェイン✨ ${SHARE_TAG}`;
  const st = STAGES[r.idx];
  return tr`STAGE ${st.label}「${st.name}」${r.hard ? tr('（ハード）') : ''}を★${r.stars}でクリア！最大${r.maxChain}チェイン✨ ${SHARE_TAG}`;
}
function afterShare(how) {
  if (how === 'copy') UI.toast(tr('シェア用の文章をコピーしたよ！'));
  else if (!how) UI.toast(tr('この端末ではシェアできないにゃ…'));
}
function shareResult() { afterShare(Native.share($('#rsBody'), shareText())); }
function shareGacha() {
  const g = UI.lastGacha;
  if (!g) return;
  const c = CAT_BY_ID[g.id];
  afterShare(Native.share($('#gaResult .gr-card'), tr`ガチャで${'★'.repeat(c.star)}「${c.name}」${g.isNew ? tr('をゲット！🎉') : tr('が来たよ！')} ${SHARE_TAG}`));
}
UI.prices = {};
UI.buying = '';
function openShop() {
  renderShop();
  UI.modal('shop', true);
  if (Native.app()) Native.iap('products');
  Track.ev('shop_open', {});
}
function renderShop() {
  const o = S.iap(), app = Native.app();
  $('#shGem').textContent = S.gems();
  const items = SHOP_ITEMS.filter((it) => !(it.once && o.adfree));
  $('#shList').innerHTML = items.map((it) => {
    const price = UI.prices[it.id] || it.price;
    const tag = it.kind === 'adfree' ? tr('<i class="sh-tag">1回だけ・おすすめ</i>') : it.bonus ? tr`<i class="sh-tag blue">おまけ +${it.bonus}個</i>` : '';
    return `<div class="sh-item ${it.kind === 'adfree' ? 'starter' : ''}">
      <div class="sh-ico"><span>${it.kind === 'adfree' ? '🎟' : '💎'}</span></div>
      <div class="sh-txt"><b>${esc(it.name)}</b>${tag}<small>${esc(it.desc)}</small></div>
      <button class="btn ${it.kind === 'adfree' ? 'play' : 'gold'} sm" data-act="buy" data-id="${it.id}" type="button" ${UI.buying ? 'disabled' : ''}>${UI.buying === it.id ? '…' : esc(price)}</button>
    </div>`;
  }).join('') + (o.adfree ? tr('<div class="sh-owned">🎟 広告カット＆スターター特典 購入ずみ</div>') : '');
  $('#shNote').innerHTML = (app ? tr('「広告カット＆スターター特典」は「購入を復元」で別の端末や再インストール後にも使えます。ダイヤは返金・換金できません。')
    : tr('※ ブラウザ版では購入できません。アプリ版でお試しください。'))
    + '<br>' + tr('🧒 未成年の方は、おうちの人に聞いてから買ってね。');
}
function buy(id) {
  if (UI.buying) return;
  if (!Native.app()) { UI.toast(tr('購入はアプリ版だけでできるよ')); return; }
  UI.buying = id; renderShop();
  Native.iap('buy', id);
  Track.ev('purchase_start', { id });
  clearTimeout(UI.buyTimer);
  UI.buyTimer = setTimeout(() => {
    if (UI.buying !== id) return;
    UI.buying = ''; refreshAll();
    UI.toast(tr('購入の画面が出なかったら、もう一度ためしてね'), 2600);
  }, 90000);
}
function grantPurchase(id, txn) {
  const it = SHOP_ITEMS.find((x) => x.id === id);
  if (!it) return false;
  const o = S.iap();
  if (txn && o.txns.indexOf(txn) >= 0) return true;
  let msg;
  if (it.kind === 'adfree') {
    o.adfree = true;
    msg = tr('🎟 広告を見ずに報酬がもらえるようになったよ！');
    if (!o.bonus) { o.bonus = true; S.addGems(it.gems); S.addFish(it.fish); msg += ` 💎+${it.gems} 🐟+${it.fish}`; }
  } else { S.addGems(it.gems); msg = `💎+${it.gems}`; }
  if (txn) { o.txns.push(txn); if (o.txns.length > 60) o.txns = o.txns.slice(-60); }
  S.setIap(o);
  showThanks(it, msg); SFX.win(); Native.haptic('success');
  Track.ev('purchase', { id });
  refreshAll();
  return true;
}
function refreshAll() {
  if (UI.cur === 'home') renderHome();
  else if (UI.cur === 'gacha') renderGacha();
  if ($('#modal-shop').classList.contains('show')) renderShop();
  if ($('#modal-event').classList.contains('show')) renderEvent();
}
Native.on.products = (ev) => { (ev.list || []).forEach((p) => { UI.prices[p.id] = p.price; }); if ($('#modal-shop').classList.contains('show')) renderShop(); return true; };
Native.on.purchased = (ev) => { UI.buying = ''; return grantPurchase(ev.id, ev.txn); };
Native.on.entitlements = (ev) => {
  const ids = ev.ids || [], o = S.iap();
  if (ids.indexOf('mugyu.adfree') >= 0 && !o.adfree) { o.adfree = true; S.setIap(o); UI.toast(tr('🎟 広告カットを復元したよ')); }
  if (ev.manual) UI.toast(ids.length ? tr('購入を復元したよ！') : tr('復元できる購入はなかったにゃ'));
  refreshAll();
  return true;
};
Native.on.iapError = (ev) => { UI.buying = ''; refreshAll(); UI.toast((ev.msg ? tr(ev.msg) : tr('購入できなかったにゃ…')) + (ev.detail ? ' (' + ev.detail + ')' : ''), 2400); return true; };
Native.on.iapCancel = () => { UI.buying = ''; refreshAll(); return true; };
Native.on.caps = () => { refreshAll(); };
function openEvent() {
  if (!S.event()) { UI.toast(tr('いまはイベントをやっていないにゃ')); return; }
  renderEvent(); UI.modal('event', true);
}
function renderEvent() {
  const evn = S.event();
  if (!evn) { UI.modal('event', false); return; }
  const ev = evn.ev, st = S.eventState(ev), it = ev.item;
  $('#evTitle').textContent = `${ev.emoji} ${ev.name}`;
  $('#evInfo').innerHTML = tr`${esc(ev.desc)}<br><b>あと${evn.daysLeft}日</b>（${ev.end.replace(/-/g, '/')}まで）`;
  $('#evCandy').innerHTML = tr`${it.emoji} ${esc(it.name)} <b>${st.candy}</b>個`;
  const stages = ev.stages || [{ id: '', name: tr('イベントステージ'), candy: ev.candyBase }];
  const cast = ev.cast || [];
  $('#evStages').innerHTML = stages.map((x, i) => {
    const open = S.eventStageOpen(x), first = x.first && !st.firsts[x.id];
    const dt = x.from ? x.from.slice(5).replace('-', '/') : '';
    const a = (x.cast && x.cast[x.cast.length - 1]) || cast[Math.min(i, cast.length - 1)];
    const thumb = `<span class="ev-thumb${x.id === 'boss' ? ' big' : ''}" style="${ev.img ? `background-image:url(${ev.img})` : ''}">${a && SHEETS[a.sheet] && CELL[a.sheet] && CELL[a.sheet][a.id] ? spr(a.sheet, a.id, 'ev-thumb-spr') : ''}</span>`;
    return `<button class="btn ${open ? (x.id === 'boss' ? 'gold' : 'play') : 'gray'} ev-stage" data-act="evPlay" data-st="${x.id}" type="button" ${open ? '' : 'aria-disabled="true"'}>
      ${thumb}<b>▶ ${esc(x.name)}</b><small class="ev-rec">${tr`推奨Lv.${S.recLv(S.eventIdx(x), false)}`}</small><small>${open ? `${it.emoji}${x.candy}` + (first ? ' ' + tr`＋初クリア💎${x.first}` : '') : tr`🔒 ${dt}から`}</small></button>`;
  }).join('');
  const adv = S.adventInfo();
  $('#evAdvent').innerHTML = adv ? `<button class="btn ${adv.pending ? 'gold' : 'gray'} ev-adv" data-act="openAdvent" type="button">${tr`🎁 アドベントカレンダー（${adv.n}/${adv.total}）`}${adv.pending ? ' ' + tr('今日のプレゼントあり！') : ''}</button>` : '';
  $('#evShop').innerHTML = ev.shop.map((x) => {
    const n = st.bought[x.id] | 0, soldOut = n >= x.limit, locked = x.need && !S.owns(x.need), can = !soldOut && !locked && st.candy >= x.cost;
    return tr`<div class="sh-item">
      <div class="sh-ico">${x.cat ? catSpr(x.cat, '') : `<span>${x.gems ? '💎' : x.mata ? '🫒' : '🐟'}</span>`}</div>
      <div class="sh-txt"><b>${esc(x.name)}</b><small>のこり ${x.limit - n} / ${x.limit}回</small></div>
      <button class="btn ${can ? 'play' : 'gray'} sm" data-act="evBuy" data-id="${x.id}" type="button" ${can ? '' : 'disabled'}>${soldOut ? tr('交換ずみ') : locked ? tr('🔒先に仲間に') : `${it.emoji}${x.cost}`}</button>
    </div>`;
  }).join('');
}
function evBuy(id) {
  const evn = S.event(); if (!evn) return;
  const ev = evn.ev, st = S.eventState(ev), x = ev.shop.find((y) => y.id === id);
  if (!x || (st.bought[x.id] | 0) >= x.limit || st.candy < x.cost || (x.need && !S.owns(x.need))) return;
  st.candy -= x.cost; st.bought[x.id] = (st.bought[x.id] | 0) + 1; S.setEventState(st);
  let msg = '';
  if (x.gems) { S.addGems(x.gems); msg = `💎+${x.gems}`; }
  if (x.fish) { S.addFish(x.fish); msg = `🐟+${x.fish}`; }
  if (x.mata) { S.addMata(x.mata); msg = `🫒+${x.mata}`; }
  if (x.cat) { const g = S.giveCat(x.cat); msg = tr`${CAT_BY_ID[x.cat].name}！ ${g.note}`; }
  UI.toast(tr('交換したよ！ ') + msg, 2200); SFX.coin(); Native.haptic('success');
  Track.ev('event_exchange', { event: ev.id, item: x.id });
  renderEvent();
}
function startEvent(stId) {
  const evn = S.event(); if (!evn) return;
  const stage = (evn.ev.stages || []).find((x) => x.id === stId) || (evn.ev.stages || [])[1] || null;
  if (stage && !S.eventStageOpen(stage)) { UI.toast(tr`${stage.name}は ${stage.from.slice(5).replace('-', '/')} から遊べるよ`); return; }
  UI.modal('event', false); UI.modal('result', false); UI.show('battle');
  B.start(stage ? S.eventIdx(stage) : S.dailyInfo().idx, false, { mode: 'event', ev: evn.ev, stage });
}
function maybeAskNotify() {
  if (!Native.app() || Store.get(KEY.notify, 0)) return;
  Store.set(KEY.notify, 1);
  setTimeout(() => Native.notify('ask'), 1200);
}
function scheduleNotify() {
  if (!Native.app()) return;
  const now = new Date(), at = (days, h) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, h, 0, 0); return Math.round(d.getTime() / 1000); };
  const loginToday = !S.loginPending();
  const items = [
    { id: 'login', title: tr('🎁 ログインボーナスが届いたにゃ'), body: tr('今日のプレゼントを受け取りにきてね'), at: loginToday ? at(1, 19) : (now.getHours() < 19 ? at(0, 19) : at(1, 19)) },
    { id: 'daily', title: tr('📅 今日のデイリーが変わったよ'), body: tr('1回目のクリアでダイヤがもらえるにゃ'), at: at(1, 12) },
    { id: 'miss', title: tr('🐾 ねこたちがさみしがってるにゃ…'), body: tr('むぎゅっとしにきてね'), at: at(3, 19) },
  ];
  { const r = S.rusu(), sec = Math.round((r.t + RUSU_MAX_H * 3600e3) / 1000); if (sec > Date.now() / 1000 + 600) items.push({ id: 'rusu', title: tr('🎣 おるすばんのお魚がいっぱいだよ'), body: tr('ねこたちが待ってるにゃ。受け取りにきてね！'), at: sec }); }
  const evn = S.event();
  if (evn && evn.daysLeft >= 2) items.push({ id: 'event', title: tr`${evn.ev.emoji} ${evn.ev.name} あと1日！`, body: tr`${evn.ev.item.emoji}${evn.ev.item.name}の交換をわすれずに！`, at: at(evn.daysLeft - 1, 19) });
  const today = S.dayNo();
  const nextEv = EVENTS.filter((e) => S.dayOf(e.start) > today && S.dayOf(e.start) - today <= 40).sort((a, b) => S.dayOf(a.start) - S.dayOf(b.start))[0];
  if (nextEv) items.push({ id: 'evstart', title: tr`${nextEv.emoji} ${nextEv.name}がはじまったよ！`, body: tr`イベントステージで${nextEv.item.emoji}${nextEv.item.name}を集めて、限定のごほうびと交換しよう`, at: at(S.dayOf(nextEv.start) - today, 12) });
  if (evn) (evn.ev.stages || []).filter((st) => st.from && S.dayOf(st.from) > today).forEach((st) => {
    items.push({ id: 'evst-' + st.id, title: tr`⭐ 「${st.name}」が登場！`, body: tr('今だけのボスに挑戦しよう。はじめてクリアするとダイヤがもらえるよ'), at: at(S.dayOf(st.from) - today, 19) });
  });
  Native.notify('schedule', items);
}
function storyArt(p) {
  if (p.art === 'world') return `<div class="st-art world" style="background-image:url(${WORLDS[p.w].img})"></div>`;
  const img = p.art === 'after' ? 'story_clear' + (p.w + 1) : 'story_' + p.art;
  return `<div class="st-art photo" style="background-image:url(${img}.jpg)"></div>`;
}
function showStory(pages, done) {
  UI.story = { pages, i: 0, done };
  renderStoryPage();
  UI.modal('story', true);
}
function renderStoryPage() {
  const st = UI.story, p = st.pages[st.i], last = st.i === st.pages.length - 1;
  $('#stBody').innerHTML = `
    ${p.title ? `<div class="st-title puffy">${esc(p.title)}</div>` : ''}
    ${storyArt(p)}
    ${p.who ? `<div class="st-who">${esc(p.who)}</div>` : ''}
    <p class="st-text ${p.who ? 'talk' : ''}">${esc(p.text)}</p>
    ${p.note ? `<p class="st-note">${esc(p.note)}</p>` : ''}
    <div class="st-foot">
      ${st.pages.length > 6 ? `<div class="st-count">${st.i + 1} / ${st.pages.length}</div>`
        : `<div class="st-dots">${st.pages.length > 1 ? st.pages.map((_, i) => `<i class="${i === st.i ? 'on' : ''}"></i>`).join('') : ''}</div>`}
      ${last ? '' : `<button class="btn gray st-skip" data-act="storySkip" type="button">${tr('スキップ')}</button>`}
      <button class="btn play st-next" data-act="storyNext" type="button">${esc(last ? (p.endLabel || tr('とじる')) : tr('つぎへ'))}</button>
    </div>`;
}
function endStory() {
  const st = UI.story; UI.story = null;
  UI.modal('story', false);
  if (st && st.done) st.done();
}
const prologuePages = () => STORY.prologue.map((p, i) => Object.assign({}, p, { title: i === 0 ? tr('プロローグ') : '', endLabel: tr('はじめる！') }));
const worldPage = (w) => ({ art: 'world', w, title: tr`ワールド${w + 1}　${WORLDS[w].name}`, text: STORY.world[w], endLabel: tr('しゅっぱつ！') });
function afterPages(w) {
  const b = BOSSES[w], n = w + 1;
  const pages = [{ art: 'after', w, title: tr`${WORLDS[w].name} クリア！`, who: b.name, text: STORY.bossAfter[b.id], note: tr`おひさまのかけらを取りもどした！（${n}/6）`, endLabel: n === 6 ? tr('つぎへ') : tr('つづける') }];
  if (n === 6) STORY.ending.forEach((p, i) => pages.push(Object.assign({}, p, { title: i === 0 ? tr('エンディング') : '', endLabel: tr('やったー！') })));
  return pages;
}
function storyWorldSeen(w) { const a = Store.get(KEY.storyw, []); return Array.isArray(a) && a.indexOf(w) >= 0; }
function markStoryWorld(w) { const a = Store.get(KEY.storyw, []); const b = Array.isArray(a) ? a : []; if (b.indexOf(w) < 0) { b.push(w); Store.set(KEY.storyw, b); } }
function showRankUp(ups) {
  const last = ups[ups.length - 1];
  const gems = ups.reduce((a, u) => a + u.gems, 0), fish = ups.reduce((a, u) => a + u.fish, 0);
  $('#rkBody').innerHTML = `<div class="rk-up puffy">RANK UP!</div>
    <div class="rk-num">${tr`ランク <b>${last.rank}</b>`}</div>
    <div class="rk-gifts"><span>💎<b>+${gems}</b></span><span>🐟<b>+${fish}</b></span></div>
    <p class="rk-note">${tr('ランクが上がるたびにプレゼント！ 5の倍数のランクではダイヤ100個')}</p>
    <button class="btn play" data-act="closeModal" data-m="rank" type="button">${tr('やったー！')}</button>`;
  UI.modal('rank', true);
  SFX.reward(); Native.haptic('success');
  Track.ev('rank_up', { rank: last.rank });
}
function renderRankPill() {
  const el = $('#homeRank'); if (!el) return;
  const ri = S.rankInfo();
  el.innerHTML = `${tr`🏆 ランク<b>${ri.rank}</b>`}<i class="rk-bar"><i style="width:${ri.max ? 100 : Math.round(ri.into / ri.need * 100)}%"></i></i><small>${ri.max ? 'MAX' : tr`あと${ri.need - ri.into}`}</small>`;
}
function rusuTime(ms) {
  const m = Math.floor(ms / 60000), h = Math.floor(m / 60);
  return h ? tr`${h}時間${m % 60}分` : tr`${m}分`;
}
function renderRusuBtn() {
  const b = $('#homeRusu'); if (!b) return;
  const r = Object.assign({}, S.rusu());
  if (S.adFree()) { r.fish *= 2; r.mata *= 2; }
  b.classList.toggle('full', r.full);
  b.innerHTML = `<i class="bar" style="width:${(r.pct * 100).toFixed(1)}%"></i>` +
    (r.full ? tr`<span>🎣 MAX！</span><span>🐟<b>${r.fish}</b></span>` : tr`<span>🎣 おるすばん</span><span>🐟<b>${r.fish}</b></span>`) +
    (r.mata ? `<span>🫒<b>${r.mata}</b></span>` : '');
}
function renderRusu(got) {
  const r = S.rusu(), t = S.team();
  const cats = `<div class="rsu-cats">${[t.a, t.leader, t.b].map((id) => `<div>${faceSpr(id, got ? 'joy' : 'idle', '')}</div>`).join('')}</div>`;
  if (got) {
    $('#rsuBody').innerHTML = cats + tr`<p class="rsu-msg">受け取ったよ！ ありがとうにゃ！</p>` +
      `<div class="rsu-got"><span>🐟<b>+${got.fish}</b></span>${got.mata ? `<span>🫒<b>+${got.mata}</b></span>` : ''}</div>` +
      tr`<button class="btn green" data-act="closeModal" data-m="rusu" type="button">OK！</button>`;
    return;
  }
  const can = r.fish >= 1, ad = Native.adAvailable(), lead = S.adFree() ? '🎟' : '📺';
  $('#rsuBody').innerHTML = '<img class="rsu-banner" src="rusu.jpg" alt="">' +
    (can ? tr`<p class="rsu-msg">ねこたちが<b>${rusuTime(r.ms)}</b>おるすばんして、<br>お魚を集めておいてくれたよ！</p>` : tr('<p class="rsu-msg">ねこたちがお魚を集めにいったよ。<br>しばらくしたら、また見にきてね！</p>')) +
    `<div class="rsu-got"><span>🐟<b>${r.fish}</b></span>${r.mata ? `<span>🫒<b>${r.mata}</b></span>` : ''}</div>` +
    `<div class="rsu-bar ${r.full ? 'full' : ''}"><i style="width:${(r.pct * 100).toFixed(1)}%"></i></div>` +
    `<div class="rsu-left">${r.full ? tr('いっぱい！ これ以上はたまらないよ') : tr`いっぱいまで あと${rusuTime(RUSU_MAX_H * 3600e3 - r.ms)}`}</div>` +
    (can && S.adFree() ? tr`<button class="btn gold" data-act="claimRusu" type="button">🎟 2倍で受け取る（広告カット特典）<small>🐟${r.fish * 2}${r.mata ? ` 🫒${r.mata * 2}` : ''}</small></button>` : '') +
    (can && !S.adFree() ? tr`<button class="btn gold" data-act="claimRusu" type="button">🎁 受け取る</button>` : '') +
    (can && ad && !S.adFree() ? tr`<button class="btn ad" data-act="adRusu" type="button">${lead} ${S.adFree() ? '' : tr('広告を見て')}2倍で受け取る<small>🐟${r.fish * 2}${r.mata ? ` 🫒${r.mata * 2}` : ''}</small></button>` : '') +
    tr`<p class="rsu-note">最大${RUSU_MAX_H}時間ぶんまでたまるよ（1時間に🐟${r.rate}・${RUSU_MATA_H}時間ごとに🫒1個）。<br>ステージを進めるほど、たくさん集まる！</p>`;
}
function openRusu() { renderRusu(); UI.modal('rusu', true); SFX.meow(); }
function claimRusu(mul) {
  const got = S.claimRusu(mul);
  if (!got) return;
  Track.ev('rusu_claim', { fish: got.fish, mata: got.mata, ad: mul > 1 });
  SFX.reward(); Native.haptic('success');
  renderRusu(got); renderHome(); scheduleNotify();
}
async function adRusu(el) {
  el.disabled = true;
  const ok = await Native.ad('rusu');
  if (!ok) { el.disabled = false; UI.toast(tr('広告を読み込めなかったにゃ…')); return; }
  claimRusu(2);
}
setInterval(() => { if (UI.cur === 'home' && !document.hidden) renderRusuBtn(); }, 30000);
function renderLogin(justGot) {
  const o = S.login(), pending = S.loginPending();
  const cur = pending ? o.n % LOGIN_BONUS.length : (o.n - 1) % LOGIN_BONUS.length;
  $('#lgGrid').innerHTML = LOGIN_BONUS.map((r, i) => {
    const got = i < cur || (!pending && i === cur);
    const cls = ['lg-cell', r.big ? 'big' : '', got ? 'got' : '', pending && i === cur ? 'today' : ''].join(' ');
    return tr`<div class="${cls}"><span>${i + 1}日目</span><span class="ico">${r.gems ? '💎' : '🐟'}</span><b>${r.gems ? r.gems : r.fish}</b></div>`;
  }).join('');
  const btn = $('#lgBtn');
  btn.textContent = pending ? tr('🎁 受け取る！') : (justGot ? tr('OK！') : tr('また明日ね'));
  btn.dataset.act = pending ? 'claimLogin' : 'closeLogin';
}
function maybeShowLogin() {
  if (UI.cur !== 'home' || $('#modal-help').classList.contains('show') || $('#modal-story').classList.contains('show') || $('#modal-cloud').classList.contains('show')) return;
  if (maybeShowWhatsNew()) return;
  if (!S.loginPending()) { maybeShowAdvent(); return; }
  renderLogin(); UI.modal('login', true);
}
function maybeShowWhatsNew() {
  if (!Store.get(KEY.seen, 0) || String(Store.get(KEY.whatsnew, '')) === WHATS_NEW.ver) return false;   // "1.1" は数として読まれるので文字にしてくらべる
  $('#wnList').innerHTML = WHATS_NEW.items.map((x) => `<li>${esc(x)}</li>`).join('');
  UI.modal('whatsnew', true);
  return true;
}
const News = {
  remote: [],
  csv(text) {
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(f); f = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += ch;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows;
  },
  parse(text) {
    const rows = this.csv(String(text || '')), head = (rows.shift() || []).map((h) => h.trim().toLowerCase());
    const col = (r, k) => { const i = head.indexOf(k); return i >= 0 ? (r[i] || '').trim() : ''; };
    const en = LANG !== 'ja';
    return rows.map((r) => ({ id: col(r, 'id'), date: col(r, 'date'), end: col(r, 'end'),
      title: (en && col(r, 'title_en')) || col(r, 'title'), body: (en && col(r, 'body_en')) || col(r, 'body') }))
      .filter((x) => x.id && x.title && /^\d{4}-\d{2}-\d{2}$/.test(x.date));
  },
  got(text) {
    try { this.remote = this.parse(text); localStorage.setItem('news-cache', text); } catch (e) { /* noop */ }
    if (UI.cur === 'home') renderNewsDot();
    if ($('#modal-news').classList.contains('show')) renderNews();
    return true;
  },
  load() {
    try { const c = localStorage.getItem('news-cache'); if (c) this.remote = this.parse(c); } catch (e) { /* noop */ }
    if (!NEWS_URL) return;
    if (Native.app()) Native.post({ type: 'news', url: NEWS_URL });
    else fetch(NEWS_URL).then((r) => r.text()).then((t) => this.got(t)).catch(() => { /* オフライン */ });
  },
  list() {
    const today = S.dayNo(), m = {};
    NEWS_LOCAL.forEach((x) => { m[x.id] = x; });
    this.remote.forEach((x) => { m[x.id] = x; });
    return Object.values(m).filter((x) => S.dayOf(x.date) <= today && (!x.end || S.dayOf(x.end) >= today))
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  },
  seen() { const v = Store.get(KEY.newsSeen, []); return Array.isArray(v) ? v : []; },
  unread() { const s = this.seen(); return this.list().filter((x) => s.indexOf(x.id) < 0).length; },
};
Native.on.news = (ev) => News.got(ev.text);
Native.on.openLink = (ev) => {
  const u = String(ev.url || '');
  if (/^mugyuneko:\/\/event/i.test(u) && !(B.active && !B.ended)) {
    setTimeout(() => { if (B.active && !B.ended) return; UI.show('home'); if (S.event()) openEvent(); }, 900);
  }
  return true;
};
function renderNewsDot() { const d = $('#newsDot'); if (d) d.classList.toggle('on', News.unread() > 0); }
function renderNews() {
  const list = News.list(), seen = News.seen();
  $('#nwBody').innerHTML = list.length ? list.map((x) => `<div class="nw-item ${seen.indexOf(x.id) < 0 ? 'new' : ''}">
      <small>${esc(x.date.replace(/-/g, '/'))}</small><b>${esc(x.title)}</b><p>${esc(x.body).replace(/\n/g, '<br>')}</p></div>`).join('')
    : `<p class="nw-empty">${tr('いまはお知らせはないにゃ')}</p>`;
}
function adventLabel(r) {
  const parts = [];
  if (r.gems) parts.push('💎' + r.gems);
  if (r.candy) parts.push(S.event().ev.item.emoji + r.candy);
  if (r.fish) parts.push('🐟' + r.fish);
  if (r.mata) parts.push('🫒' + r.mata);
  return parts;
}
function renderAdvent(justGot) {
  const info = S.adventInfo();
  if (!info) { UI.modal('advent', false); return; }
  const ev = info.ev, today = info.pending ? info.n : info.n - 1;
  $('#advLead').innerHTML = tr`毎日ひとつ、プレゼントがもらえるよ！<br>25こ目は <b>💎${ev.advent[ev.advent.length - 1].gems}</b> と ${ev.item.emoji}<b>${ev.advent[ev.advent.length - 1].candy || 0}</b>！`;
  $('#advGrid').innerHTML = ev.advent.map((r, i) => {
    const got = i < info.n, cls = ['lg-cell', r.big ? 'big' : '', got ? 'got' : '', info.pending && i === info.n ? 'today' : ''].join(' ');
    const lb = adventLabel(r);
    return `<div class="${cls}"><span>${i + 1}</span><span class="ico">${lb[0].slice(0, 2)}</span><b>${lb.length > 1 ? lb.join(' ') : lb[0].replace(/^\D+/, '')}</b></div>`;
  }).join('');
  const btn = $('#advBtn');
  btn.textContent = info.pending ? tr('🎁 受け取る！') : (justGot ? tr('OK！') : info.n >= info.total ? tr('ぜんぶ受け取ったよ！') : tr('また明日ね'));
  btn.dataset.act = info.pending ? 'claimAdvent' : 'closeAdvent';
}
function maybeShowAdvent() {
  const info = S.adventInfo();
  if (!info || !info.pending || UI.cur !== 'home' || $('#modal-login').classList.contains('show')) return;
  renderAdvent(); UI.modal('advent', true);
}
const Cloud = {
  offer: null, confirmLocal: false,
  localMap() {
    const m = {};
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf('mugyu-') === 0) m[k] = localStorage.getItem(k); } } catch (e) { /* noop */ }
    return m;
  },
  sum(map) {
    const get = (k, d) => { const v = map[k]; if (v === null || v === undefined) return d; try { return JSON.parse(v); } catch (e) { return v; } };
    const st = get(KEY.stars, {}), n = st && st.n && typeof st.n === 'object' ? Object.keys(st.n).filter((k) => (st.n[k] | 0) > 0).length : 0;
    const ow = get(KEY.owned, []);
    const cats = new Set(STARTER_CATS.concat(Array.isArray(ow) ? ow : []).filter((id) => CAT_BY_ID[id])).size;
    const exp = Math.max(0, Number(get(KEY.rank, 0)) || 0);
    return { exp, rank: S.rankInfo(exp).rank, stages: n, cats, gems: Math.max(0, Number(get(KEY.gems, 0)) || 0), fish: Math.max(0, Number(get(KEY.fish, 0)) || 0) };
  },
  ahead(a, b) { return (a.exp - b.exp) || (a.stages - b.stages) || (a.cats - b.cats); },
  onReport(ev) {
    let map = null;
    if (ev && typeof ev.json === 'string') { try { map = JSON.parse(ev.json); } catch (e) { map = null; } }
    if (!map || typeof map !== 'object') { if (ev && ev.final) this.agree(); return; }
    const c = this.sum(map), l = this.sum(this.localMap());
    if (this.ahead(c, l) > 0) {
      this.offer = { map, c, l }; this.confirmLocal = false;
      Native.post({ type: 'cloudHold' });
      this.maybeAsk();
    } else if (!this.offer) this.agree();
  },
  agree() { this.offer = null; Native.post({ type: 'cloudOk' }); },
  maybeAsk() {
    if (!this.offer || UI.cur !== 'home' || B.active || $('#modal-story').classList.contains('show') || $('#modal-help').classList.contains('show')) return;
    UI.modal('login', false);
    this.render(); UI.modal('cloud', true);
  },
  render() {
    const o = this.offer;
    const box = (cls, title, s) => `<div class="cl-box ${cls}"><b>${title}</b>
      <dl><dt>${tr('ランク')}</dt><dd>${s.rank}</dd><dt>${tr('クリア')}</dt><dd>${tr`${s.stages}面`}</dd><dt>${tr('ねこ')}</dt><dd>${tr`${s.cats}匹`}</dd><dt>💎</dt><dd>${s.gems}</dd><dt>🐟</dt><dd>${s.fish}</dd></dl></div>`;
    $('#clBody').innerHTML = `<p class="cl-lead">${tr('同じ Apple ID で遊んだデータが iCloud にありました。どちらのデータで遊びますか？')}</p>
      <div class="cl-pair">${box('cloud', '☁️ iCloud', o.c)}${box('here', tr('📱 この iPhone'), o.l)}</div>
      <button class="btn play" data-act="cloudUse" type="button">${tr('☁️ iCloud のデータで続きから遊ぶ')}</button>
      <button class="btn gray" data-act="cloudKeep" type="button">${this.confirmLocal ? tr('本当に？ iCloud のデータは消えます（もう一度押す）') : tr('この iPhone のデータを使う')}</button>
      <p class="cl-note">${tr('選ばなかったほうのデータは消えます。')}</p>`;
  },
  useCloud() {
    const o = this.offer; if (!o) return;
    window.__mugyuRestoring = true;
    try {
      Object.keys(this.localMap()).forEach((k) => localStorage.removeItem(k));
      Object.keys(o.map).forEach((k) => localStorage.setItem(k, String(o.map[k])));
    } catch (e) { console.error(e); }
    window.__mugyuRestoring = false;
    if (window.__mugyuPushSave) window.__mugyuPushSave();
    UI.modal('cloud', false); this.agree();
    UI.afterRestore(); renderHome();
    UI.toast(tr('☁️ iCloud のデータで続きから遊べるよ！'), 2400);
  },
  keepLocal() {
    if (!this.confirmLocal) { this.confirmLocal = true; this.render(); return; }
    UI.modal('cloud', false); this.agree();
    UI.toast(tr('📱 この iPhone のデータで遊ぶよ'), 1800);
  },
};
Native.on.cloud = (ev) => { Cloud.onReport(ev); return true; };
function renderHelp() {
  const hs = $('#helpStory'); if (hs) hs.innerHTML = `<button class="btn blue hp-tut" data-act="storyPrologue" type="button">${tr('📖 お話をもう一度見る')}</button>`;
  const ico = (sheet, name) => `<div class="hp-ico">${spr(sheet, name, '')}</div>`;
  const row = (icon, title, text) => `<div class="hp-row">${icon}<div class="hp-txt"><b class="hp-ttl">${title}</b><span>${text}</span></div></div>`;
  const three = `<div class="hp-ico hp-three">${['red', 'red', 'red'].map((id) => spr('puyo', id, '')).join('')}<i></i></div>`;
  const gm = ['foam', 'grass', 'timer', 'cream'].map((k) => row(ico('gimmicks', k), GIMMICK_INFO[k].name, esc(GIMMICK_INFO[k].desc))).join('');
  const rules = Object.keys(RULE_INFO).map((k) => `<span class="hp-rule">${RULE_INFO[k].icon} ${esc(RULE_INFO[k].name)}</span>`).join('');
  $('#helpBody').innerHTML = tr`
    <button class="btn play hp-tut" data-act="tutAgain" type="button">👆 チュートリアルをやってみる</button>
    <h4 class="hp-h">きほん</h4>
    ${row(three, tr('なぞって消す'), tr('同じ色のねこを<b>3匹以上</b>、指でなぞってつなげよう（ななめもOK）。指をはなすと<b>すぐ攻撃！</b>'))}
    ${row(ico('gimmicks', 'fishGold'), tr('金魚ボム（5〜6匹）'), tr('5〜6匹つなげるとできるよ。<b>タップ</b>するか、となりのねこを消すと<b>まわり3×3</b>が爆発！'))}
    ${row(ico('fx', 'pawRainbow'), tr('レインボー肉球ボム（7匹以上）'), tr('7匹以上つなげるとできるよ。爆発すると、盤面で<b>いちばん多い色のねこ</b>をぜんぶ消す！'))}
    ${row('<div class="hp-ico"><i class="ic ic-party"></i></div>', tr('FEVER!!（10匹以上）'), tr`${FEVER_N}匹以上つなげると<b>FEVER!!</b>　その攻撃が<b>${FEVER_DMG}倍</b>、つづく<b>${FEVER_TURNS}ターン</b>は攻撃が<b>${FEVER_ATK}倍</b>になるよ`)}
    ${row(`<div class="hp-ico">${faceSpr('white', 'atk', '')}</div>`, tr('必殺技'), tr('ゲージが<b>100%</b>になったら、下のねこのボタンをタップ！<b>得意な色</b>のねこを消すとゲージが<b>2倍</b>たまって、その色の攻撃もアップ。スキルは1ターンに1回まで'))}
    <h4 class="hp-h">敵とボス</h4>
    ${row(ico('enemies', 'cuke'), tr('きゅうり・ねむり'), tr('敵が「あと○ターン」で攻撃してくると、きゅうりや、ねむったねこ（つなげない）が出るよ。<b>となりのねこを消す</b>と元にもどる'))}
    ${row(ico('fx', 'bossShield'), tr('シールド'), tr`指定の色のねこを決まった数（ボスはふつう${SHIELD_NEED_NORMAL}匹・ハードとタワーは${SHIELD_NEED}匹）消すとBREAK!!　その一撃はダメージ<b>${BREAK_MUL}倍</b>。ときどき2ターン気絶して、そのあいだはダメージ<b>${STUN_MUL}倍</b>。割るまでは、ほかの色のダメージが少なくなる。ハードではすべての敵、タワーは${TOWER_SHIELD_FROM}Fからすべての敵がシールドを持つ`)}
    ${row(ico('gimmicks', 'can'), tr('缶詰'), tr('となりのねこを消すと、<b>お魚</b>と<b>スキルゲージ</b>がもらえるよ'))}
    <h4 class="hp-h">ワールド2からの仕掛け</h4>
    ${gm}
    <h4 class="hp-h">特別ルールの面</h4>
    <div class="hp-rules">${rules}</div>
    <p class="hp-note">ステージえらびの各面にアイコンが出るよ。面のはじめにルールが表示されるので、よく読んでね。</p>
    <h4 class="hp-h">やりこみ</h4>
    ${row('<div class="hp-ico" style="font-size:2em">🎯</div>', tr('ステージのチャレンジ'), tr`どの面にも1つ「チャレンジ」があるよ（例：7ターン以内、赤ねこだけ）。はじめて達成すると<b>💎${CHALLENGE_GEMS}</b>（ハードは💎${Math.round(CHALLENGE_GEMS * 1.5)}）。面のはじめと結果画面に出るよ`)}
    ${Native.caps.privacy ? tr('<button class="btn gray hp-tut" data-act="adPrivacy" type="button">🔒 広告のプライバシー設定</button>') : ''}
    ${row('<div class="hp-ico" style="font-size:2em">📖</div>', tr('ねこ図鑑'), tr`ねこを集めると、${DEX_TIERS.map((t) => t.n + tr('匹')).join(tr('・'))}でダイヤのごほうび！まだ会っていないねこはシルエットで見られるよ`)}`;
  $('#helpBody').insertAdjacentHTML('afterbegin', `<div class="hp-lang"><span>🌐 Language</span>${LANGS.map(([k, n]) => `<button class="${LANG === k ? 'on' : ''}" data-act="setLang" data-lang="${k}" type="button">${n}</button>`).join('')}</div>`);
}
const KIT_WHY = () => tr('この色のねこを消すと、必殺技ゲージが2倍たまって、その色の攻撃もアップ');
function openDex() { renderDex(); UI.modal('dex', true); }
function renderDex() {
  const n = S.dexCount(), got = S.dexClaimed();
  $('#dxCount').innerHTML = tr`集めたねこ <b>${n}</b> / ${CATS.length}`;
  $('#dxBar').style.width = Math.round(n / CATS.length * 100) + '%';
  $('#dxTiers').innerHTML = DEX_TIERS.map((t) => {
    const done = got.indexOf(t.n) >= 0, can = n >= t.n && !done;
    return `<button class="dx-tier ${done ? 'done' : ''} ${can ? 'can' : ''}" ${can ? `data-act="dexClaim" data-n="${t.n}"` : ''} type="button">
      <b>${t.n}${tr('匹')}</b><span>💎${t.gems}</span><small>${done ? tr('受け取りずみ') : can ? tr('タップで受け取る！') : tr`あと${t.n - n}匹`}</small></button>`;
  }).join('');
  $('#dxDetail').innerHTML = `<p class="dx-hint">${tr('ねこをタップすると、プロフィールが見られるよ。同じねこがガチャで出て限界突破すると、ひみつのプロフィールが開くよ！')}</p>`;
  $('#dxGrid').innerHTML = [4, 3, 2, 1].map((star) => {
    const list = CATS.filter((c) => c.star === star);
    return `<h4 class="dx-h s${star}">${'★'.repeat(star)}<span>${list.filter((c) => S.owns(c.id)).length}/${list.length}</span></h4><div class="dx-grid ${list.length === 4 ? 'big' : ''}">${list.map((c) => {
      const own = S.owns(c.id);
      return `<button class="dx-cat s${star} ${own ? '' : 'unknown'}" data-act="dexCat" data-id="${c.id}" type="button">
        <div class="dx-spr">${own ? faceSpr(c.id, 'idle', '') : catSpr(c.id, '')}</div><span>${own ? esc(c.name) : tr('？？？')}</span>${own ? `<i class="dx-dot" style="background:${PIECE_BY_ID[c.color].color}"></i>` : ''}</button>`;
    }).join('')}</div>`;
  }).join('');
}
function dexCat(id) {
  if (!S.owns(id)) { const c = CAT_BY_ID[id]; UI.toast(c.star >= 4 ? tr`${'★'.repeat(c.star)}のねこ。レアガチャだけで出てくるよ！` : tr`${'★'.repeat(c.star)}のねこ。ノーマルガチャとレアガチャで出てくるよ！`); return; }
  openProfile(id);
}
function dexClaim(n) {
  const g = S.claimDex(Number(n));
  if (!g) return;
  SFX.reward(); Native.haptic('success');
  UI.toast(tr`図鑑${n}匹ボーナス！ 💎+${g}`);
  renderDex(); if (UI.cur === 'home') renderHome();
}
function plateSize(name) {
  const w = [...name].reduce((a, ch) => a + (ch.charCodeAt(0) > 0x2fff ? 1 : 0.55), 0);
  return Math.min(1, 8.4 / Math.max(w, 1)).toFixed(2);
}
function nameSize(name) {
  const w = [...name].reduce((a, ch) => a + (ch.charCodeAt(0) > 0x2fff ? 1 : 0.55), 0);
  return Math.min(1.45, 9.6 / Math.max(w, 1)).toFixed(2);
}
const POSES = ['idle', 'joy', 'atk', 'hurt'];
function openProfile(id) { UI.pf = { id, pose: 'idle' }; renderProfile(); UI.modal('profile', true); SFX.meow(); }
function renderProfile() {
  const id = UI.pf.id, c = CAT_BY_ID[id], p = CAT_PROFILE[id] || {}, sk = SKILLS[c.skill], plus = S.plus(id);
  const p2 = CAT_PROFILE2[id] || {}, fr = p2.friend ? CAT_BY_ID[p2.friend] : null;
  const poseName = { idle: tr('ふだん'), joy: tr('よろこび'), atk: tr('こうげき'), hurt: tr('ダメージ') };
  const wb = (l) => String(l).replace(/(リーダー|ないしょ|とっておき)/, '$1<wbr>');
  const row = (label, val, sub) => `<div class="pf-row"><span>${wb(label)}</span><div><b>${val}</b>${sub ? `<small>${sub}</small>` : ''}</div></div>`;
  $('#pfBody').innerHTML = `
    <div class="pf-top s${c.star}">
      <button class="pf-nav" data-act="pfMove" data-d="-1" type="button">◀</button>
      <div class="pf-title"><span class="pf-stars">${'★'.repeat(c.star)}</span><b class="puffy" style="font-size:${nameSize(c.name)}em">${esc(c.name)}</b></div>
      <button class="pf-nav" data-act="pfMove" data-d="1" type="button">▶</button>
    </div>
    <div class="pf-stage" style="--cc:${PIECE_BY_ID[c.color].color}" data-act="pfPet">
      <div class="pf-spr" id="pfSpr">${faceSpr(id, UI.pf.pose, '')}</div>
      <div class="pf-quote">${tr`「${esc(p.line || '')}」`}</div>
      <div class="pf-tip">${tr('タップでなでなで')}</div>
    </div>
    <div class="pf-poses">${POSES.map((k) => `<button class="${UI.pf.pose === k ? 'on' : ''}" data-act="pfPose" data-p="${k}" type="button">${poseName[k]}</button>`).join('')}</div>
    <div class="pf-box">
      ${row('Lv', `Lv.${S.lv(id)}${plus ? `  ✨+${plus}` : ''}`, `❤️ HP ${S.catHp(id)}  ⚔️ ${tr('攻撃')} ${S.catAtk(id)}`)}
      ${row(tr('得意な色'), kitText(c), KIT_WHY())}
      ${row(tr('必殺技'), `${sk.icon} ${esc(sk.name)}`, esc(sk.desc))}
      ${LEADER[id] ? row(tr('リーダー特性'), `👑 ${esc(LEADER[id].name)}`, esc(LEADER[id].desc)) : ''}
    </div>
    <h4 class="pf-h">${tr('プロフィール')}</h4>
    <div class="pf-box">
      ${row(tr('性格'), esc(p.persona || ''))}
      ${p2.bday ? row(tr('誕生日'), tr`${p2.bday[0]}月${p2.bday[1]}日` + (isBday(id) ? ` <span class="pf-bday">${tr('今日がお誕生日！')}</span>` : '')) : ''}
      ${row(tr('好きなもの'), esc(p.likes || ''))}
      ${row(tr('趣味'), esc(p.hobby || ''))}
      ${fr ? `<div class="pf-row pf-friend"><span>${tr('なかよし')}</span><div>
        <button class="pf-fr" data-act="pfFriend" data-id="${fr.id}" type="button" ${S.owns(fr.id) ? '' : 'disabled'}>
          <span class="pf-fr-face">${faceSpr(fr.id, 'idle', S.owns(fr.id) ? '' : 'silhouette')}</span>
          <span><b>${S.owns(fr.id) ? esc(fr.name) : tr('？？？')}</b><small>${esc(p2.why)}</small></span></button></div></div>` : ''}
    </div>
    <h4 class="pf-h">${tr('ひみつのプロフィール')}<small>${tr('同じねこが出て限界突破すると開くよ')}</small></h4>
    <div class="pf-box pf-ex">${PROFILE_UNLOCK.map((u) => {
      const ex = CAT_PROFILE_EX[id] || {};
      if (plus < u.plus) return `<div class="pf-row locked"><span>${wb(u.label)}</span><div><b>🔒 ${tr`限界突破 +${u.plus} で開く`}</b></div></div>`;
      return row(u.label, u.key === 'line2' ? tr`「${esc(ex[u.key] || '')}」` : esc(ex[u.key] || ''));
    }).join('')}</div>`;
}
function isBday(id) { const b = (CAT_PROFILE2[id] || {}).bday, d = new Date(); return !!b && d.getMonth() + 1 === b[0] && d.getDate() === b[1]; }
function pfFriend(id) { if (!S.owns(id)) return; UI.pf = { id, pose: 'idle' }; renderProfile(); $('#pfBody').scrollTop = 0; SFX.meow(); }
function pfMove(d) {
  const own = CATS.filter((c) => S.owns(c.id));
  const i = own.findIndex((c) => c.id === UI.pf.id);
  UI.pf = { id: own[(i + Number(d) + own.length) % own.length].id, pose: 'idle' };
  renderProfile(); SFX.click();
}
function pfPet() {
  const el = $('#pfSpr');
  if (!el) return;
  el.innerHTML = faceSpr(UI.pf.id, 'joy', '');
  el.classList.remove('pet'); void el.offsetWidth; el.classList.add('pet');
  SFX.meow(); Native.haptic('light');
  const st = el.parentElement;
  const q = st.querySelector('.pf-quote'), ex = CAT_PROFILE_EX[UI.pf.id];
  if (q) {
    const lines = ((CAT_PROFILE2[UI.pf.id] || {}).pets || []).slice();
    if (ex && S.plus(UI.pf.id) >= 5) lines.push(ex.line2);
    if (lines.length) { UI.pfPetN = ((UI.pfPetN || 0) + 1) % lines.length; q.textContent = tr`「${lines[UI.pfPetN]}」`; q.classList.remove('qpop'); void q.offsetWidth; q.classList.add('qpop'); }
  }
  for (let k = 0; k < 3; k++) {
    const h = document.createElement('div'); h.className = 'pf-heart'; h.textContent = '💗';
    h.style.left = (35 + Math.random() * 30) + '%'; h.style.animationDelay = (k * 0.12) + 's';
    st.appendChild(h); setTimeout(() => h.remove(), 1300);
  }
  clearTimeout(UI.pfPetT); UI.pfPetT = setTimeout(() => { const e2 = $('#pfSpr'); if (e2) e2.innerHTML = faceSpr(UI.pf.id, UI.pf.pose, ''); }, 1200);
  clearTimeout(UI.pfLineT); UI.pfLineT = setTimeout(() => { const q2 = $('#pfBody .pf-quote'), p0 = CAT_PROFILE[UI.pf.id]; if (q2 && p0) q2.textContent = tr`「${p0.line}」`; }, 2600);
}
const ACT = {
  go(d) { SFX.back(); UI.modal('result', false); UI.modal('pause', false); if (UI.cur === 'battle') B.abort(); UI.show(d.to); },
  play() { UI.show('stages'); },
  openTeam() { UI.teamSlot = 0; UI.teamFocus = null; renderTeam(); UI.modal('team', true); },
  openGacha() { UI.show('gacha'); },
  openMission() { renderMission(); UI.modal('mission', true); },
  openDex() { openDex(); },
  dexCat(d) { dexCat(d.id); },
  pfMove(d) { pfMove(d.d); },
  pfPose(d) { UI.pf.pose = d.p; renderProfile(); },
  pfPet() { pfPet(); },
  dexClaim(d) { dexClaim(d.n); },
  cloudUse() { Cloud.useCloud(); },
  cloudKeep() { Cloud.keepLocal(); },
  closeModal(d) { UI.modal(d.m, false); if (UI.cur === 'home') renderHome(); if (UI.cur === 'stages') renderStages(); if (UI.cur === 'battle') refreshResult(); if (d.m === 'help') maybeShowLogin(); },
  help() { renderHelp(); UI.modal('help', true); },
  tutAgain() { UI.modal('help', false); UI.modal('pause', false); if (UI.cur === 'battle') B.abort(); UI.show('battle'); B.start(0, false, { tut: true }); },
  tutSkip() { B.tutSkip(); },
  setLang(d) { if (d.lang !== LANG) setLang(d.lang); },
  homeBg(d) {
    if (d.bg === 'night' && !S.adFree()) { UI.toast(tr('「夜のお祭り」は、広告カット＆スターター特典を買うと選べるよ')); return; }
    S.setHomeBg(d.bg); applyHomeBg(); refreshSound();
  },
  adPrivacy() { Native.post({ type: 'ad', action: 'privacy' }); },
  claimLogin() {
    const got = S.claimLogin();
    if (!got) return;
    SFX.reward(); Native.haptic('success');
    UI.toast(tr`${got.day + 1}日目のプレゼント！ ${got.r.gems ? '💎+' + got.r.gems : '🐟+' + got.r.fish}`);
    renderLogin(true); renderHome();
    Track.ev('login_bonus', { day: got.day + 1 });
  },
  closeLogin() { UI.modal('login', false); renderHome(); maybeShowAdvent(); },
  openAdvent() { renderAdvent(); UI.modal('advent', true); },
  openNews() {
    renderNews(); UI.modal('news', true);
    Store.set(KEY.newsSeen, News.list().map((x) => x.id).concat(News.seen()).filter((v, i, a) => a.indexOf(v) === i).slice(0, 60));
    renderNewsDot();
  },
  closeWhatsNew() { Store.set(KEY.whatsnew, WHATS_NEW.ver); UI.modal('whatsnew', false); maybeShowLogin(); },
  claimAdvent() {
    const got = S.claimAdvent();
    if (!got) return;
    SFX.reward(); Native.haptic('success');
    UI.toast(tr`${got.day + 1}日目のプレゼント！ ${adventLabel(got.r).join(' ')}`);
    renderAdvent(true); renderHome();
    if ($('#modal-event').classList.contains('show')) renderEvent();
    Track.ev('advent', { event: got.ev.id, day: got.day + 1 });
  },
  closeAdvent() { UI.modal('advent', false); renderHome(); if ($('#modal-event').classList.contains('show')) renderEvent(); },
  bgm() { Bgm.toggle(); refreshSound(); },
  seToggle() { SE.toggle(); refreshSound(); SFX.click(); },
  openSound() { UI.cloudInfo = null; refreshSound(); UI.modal('sound', true); SFX.click(); if (Native.app()) Native.post({ type: 'cloudCheck' }); },
  cloudCheck() { UI.cloudInfo = null; const el = $('#stCloud'); if (el) el.innerHTML = cloudInfoHtml(); Native.post({ type: 'cloudCheck' }); },
  doc(d) { openDoc(d.doc); SFX.click(); },
  mailUs() { mailUs(); },
  openForm() {
    const c = Native.caps, info = `${c.version || '?'} / iOS ${c.ios || '?'} / ${c.model || '?'} / ${LANG}`;
    const url = `${APP_INFO.form}?usp=pp_url&entry.${APP_INFO.form_device_entry}=${encodeURIComponent(info)}`;
    if (Native.app()) Native.post({ type: 'open', url }); else window.open(url, '_blank');
  },
  copyMail() { Native.post({ type: 'copy', text: APP_INFO.email }); UI.toast(tr('📋 コピーしたよ')); },
  skcToggle() { S.setSkillConfirm(!S.skillConfirm()); refreshSound(); },
  storyToggle() { S.setStoryRepeat(!S.storyRepeat()); refreshSound(); },
  gmiToggle() { S.setGimmickTip(!S.gimmickTip()); refreshSound(); },
  storyNext() { const st = UI.story; if (!st) return; if (st.i < st.pages.length - 1) { st.i++; renderStoryPage(); } else endStory(); },
  storySkip() { endStory(); },
  storyPrologue() {
    UI.modal('help', false);
    const pages = prologuePages().map((p) => Object.assign({}, p, { endLabel: tr('とじる') }));
    WORLDS.forEach((_, w) => {
      const last = STAGES.findIndex((s) => s.world === w && s.no === 10);
      if (last >= 0 && S.starOf(last, false) > 0) pages.push(worldPage(w), ...afterPages(w));
    });
    pages[pages.length - 1] = Object.assign({}, pages[pages.length - 1], { endLabel: tr('とじる') });
    showStory(pages, null);
  },
  skillYes() { B.skillAnswer(true); },
  skillNo() { B.skillAnswer(false); },
  skillNever() { B.skillAnswer(true, true); },
  hcat(d, el) {
    const hop = el.querySelector('.hc-hop');
    hop.classList.remove('hop'); void hop.offsetWidth; hop.classList.add('hop');
    SFX.meow(); Native.haptic('light');
    const br = el.querySelector('.hc-breathe');
    br.innerHTML = faceSpr(d.id, 'joy', '');
    clearTimeout(el._joy); el._joy = setTimeout(() => { br.innerHTML = faceSpr(d.id, 'idle', ''); }, 1300);
    const h = document.createElement('div'); h.className = 'heart'; h.textContent = '💗';
    el.appendChild(h); setTimeout(() => h.remove(), 900);
  },
  mode(d) { S.setHard(d.hard === '1'); renderStages(); },
  stage(d) { startStage(Number(d.idx)); },
  world(d) { const w = Number(d.w); UI.openWorld = UI.openWorld === w ? -1 : w; renderStages(); },
  daily() { startDaily(); },
  shareResult() { shareResult(); },
  shareGacha() { shareGacha(); },
  tower() { startTower(); },
  towerGo(d) { towerGo(d.resume === '1'); },
  slot(d) { UI.teamSlot = Number(d.i); UI.teamFocus = null; renderTeam(); },
  tmcat(d) { assignCat(d.id); },
  lvup(d) { if (UI.hold && UI.hold.n) return; levelUp(d.id, d.n); },
  capBreak(d) { capBreak(d.id); },
  pfFriend(d) { pfFriend(d.id); },
  openRusu() { openRusu(); },
  claimRusu() { claimRusu(S.adFree() ? 2 : 1); },
  adRusu(d, el) { adRusu(el); },
  buyMata(d) { buyMata(d.n); },
  teamUp() { teamLevelUp(); },
  msTab(d) { UI.missionTab = d.tab; renderMission(); },
  claim(d) { claim(d.kind, d.id); },
  spinFish() { gachaSpin('fish'); },
  spinGem() { gachaSpin('gem'); },
  spinAd() { gachaSpin('ad'); },
  spin10() { gacha10('gem10'); },
  spinFish10() { gacha10('fish10'); },
  gaTab(d) { if (UI.busy) return; UI.gaKind = d.k; renderGacha(); },
  openRates() { UI.modal('rates', true); },
  gaSkip() { gaSkip(); },
  ga10Ok() { $('#ga10').className = 'ga-result ga10'; renderGacha(); },
  openShop() { openShop(); },
  buy(d) { buy(d.id); },
  restore() { if (!Native.app()) { UI.toast(tr('アプリ版で使えるよ')); return; } Native.iap('restore'); UI.toast(tr('確認しています…')); },
  openEvent() { openEvent(); },
  evBuy(d) { evBuy(d.id); },
  evPlay(d) { startEvent(d && d.st); },
  adDouble(d, el) { adDouble(el); },
  adContinue(d, el) { adContinue(el); },
  gachaOk() { $('#gaResult').className = 'ga-result'; $('#gaCapsule').className = 'ga-capsule'; $('#gaCapsule').innerHTML = ''; renderGacha(); },
  pause() { B.pause(); },
  resume() { B.resume(); },
  retry() { B.restart(); },
  continue() {
    if (B.continueBattle()) { UI.modal('result', false); UI.toast(tr('HP全回復！がんばるにゃ！')); return; }
    UI.toast(tr('💎ダイヤがたりないにゃ…ショップで手に入るよ'));
    openShop();
  },
};
const NO_CLICK = new Set(['hcat', 'claimLogin', 'claimAdvent', 'claimRusu', 'adRusu', 'dexClaim', 'claim', 'pfPet']);
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = ACT[el.dataset.act];
  if (!fn) { console.error(tr('未定義の操作: ') + el.dataset.act); return; }
  if (!NO_CLICK.has(el.dataset.act)) SFX.click();
  fn(el.dataset, el);
});
function fitApp() {
  const app = $('#app');
  app.style.setProperty('--aw', Math.min(app.clientWidth, app.clientHeight * 0.5625) + 'px');
}
async function boot() {
  translateStatic();
  startIconize();
  SE.init();
  fitApp();
  window.addEventListener('resize', fitApp);
  document.addEventListener('pointerdown', () => { SFX.unlock(); Bgm.kick(); }, { passive: true });
  await Assets.load((p) => { $('#loadFill').style.width = Math.round(p * 100) + '%'; });
  if (Assets.failed.length) $('#loadText').textContent = tr('読み込めない画像: ') + Assets.failed.join(', ');
  if (Store.get(KEY.gift, null) === null) { S.addGems(30); Store.set(KEY.gift, 1); }
  Bgm.init();
  S.team();
  UI.show('home');
  const firstHelp = () => { if (!Store.get(KEY.seen, 0)) { renderHelp(); UI.modal('help', true); Store.set(KEY.seen, 1); Store.set(KEY.whatsnew, WHATS_NEW.ver); } maybeShowLogin(); };
  News.load();
  if (!Store.get(KEY.prologue, 0)) { Store.set(KEY.prologue, 1); showStory(prologuePages(), firstHelp); }
  else firstHelp();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) maybeShowLogin(); else scheduleNotify(); });
  window.addEventListener('pagehide', scheduleNotify);
  scheduleNotify();
  Track.ev('app_open', { teamLv: S.teamLevel() });
}
window.MG = { S, B, Quest, UI, SFX, Assets, Bgm };
window.addEventListener('error', (e) => { (window.__errs = window.__errs || []).push(String(e.message) + ' @' + (e.filename || '') + ':' + e.lineno); });
window.addEventListener('unhandledrejection', (e) => { (window.__errs = window.__errs || []).push('promise: ' + String(e.reason && e.reason.stack || e.reason)); });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
