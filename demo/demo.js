'use strict';
const DEMO_TEXT = {
  ja: {
    badge: 'ブラウザ体験版', lead: 'なぞって つなげる\nねこパズルRPG', play: '▶ あそぶ', cont: (n) => `▶ つづき（${n}／${DEMO_STAGES}）`, again: '▶ もう一度あそぶ',
    free: '無料・登録なし・5面', store: 'App Storeで本編を見る',
    note: '広告・課金なし。記録はこのブラウザだけに保存します。\nコードと絵はAIも使って作りました。',
    lvup: (a, b) => `ねこたちがレベルアップ！ Lv.${a} → Lv.${b}`, next: (n) => `▶ 次へ（${n}／${DEMO_STAGES}）`, finish: '▶ 体験版クリア！',
    turns: 'ターン', retry: 'もういちど', title: 'タイトル',
    lose: 'ねこたちのHPがなくなっちゃった…', loseHelp: '次は、ねこたちが少し強くなるよ', loseBtn: '▶ もういちど挑戦',
    endT: '体験版クリア！', endS: 'あそんでくれて、ありがとう！', endH: '本編では、ここから…',
    endL: ['6つの世界・全60ステージ', '22匹のねこと、それぞれの必殺技', '季節のイベントと、むぎゅタワー'],
    storeBig: 'App Storeで続きをあそぶ', storeSmall: 'iPhone・iPad／基本無料（広告・課金あり）',
    carry: '体験版の記録は、本編には引きつげません。', other: 'App StoreのページはiPhone・iPadで開いてください。',
    share: '友だちに教える', shareText: 'ねこをつなげるパズル「むぎゅねこパズル」の体験版をクリアしたよ🐱', copied: 'リンクをコピーしたよ',
    load: 'ねこたちを呼んでいます…', failed: '読みこめない絵があります。通信を確かめて、ページを開きなおしてください。', toTitle: '🏠 タイトルへ',
  },
  en: {
    badge: 'Browser Demo', lead: 'Swipe, link & fight!\nA cozy cat puzzle RPG', play: '▶ Play', cont: (n) => `▶ Continue (${n}/${DEMO_STAGES})`, again: '▶ Play again',
    free: 'Free · No sign-up · 5 stages', store: 'See the full game on the App Store',
    note: 'No ads or purchases. Progress stays in this browser.\nMade with the help of AI (code and art).',
    lvup: (a, b) => `Your cats leveled up! Lv.${a} → Lv.${b}`, next: (n) => `▶ Next (${n}/${DEMO_STAGES})`, finish: '▶ Demo clear!',
    turns: 'Turns', retry: 'Retry', title: 'Title',
    lose: 'Your cats ran out of HP…', loseHelp: 'They will be a little stronger next time.', loseBtn: '▶ Try again',
    endT: 'Demo Clear!', endS: 'Thank you for playing!', endH: 'The full game has…',
    endL: ['6 worlds and 60 stages', '22 cats, each with a special move', 'Seasonal events and Mugyu Tower'],
    storeBig: 'Keep playing on the App Store', storeSmall: 'iPhone & iPad / Free (ads and in-app purchases)',
    carry: 'Demo progress does not carry over.', other: 'Open the App Store page on an iPhone or iPad.',
    share: 'Share', shareText: 'I cleared the demo of Mugyu Neko Puzzle, a cozy cat puzzle 🐱', copied: 'Link copied',
    load: 'Calling the cats…', failed: 'Some images could not be loaded. Please check your connection and reload.', toTitle: '🏠 Title',
  },
  zh: {
    badge: '瀏覽器試玩版', lead: '滑一滑、連起來！\n貓咪益智RPG', play: '▶ 開始遊玩', cont: (n) => `▶ 繼續（${n}／${DEMO_STAGES}）`, again: '▶ 再玩一次',
    free: '免費・免註冊・5關', store: '在 App Store 查看完整版',
    note: '沒有廣告與付費。紀錄只儲存在這個瀏覽器。\n程式與圖像也使用了 AI 製作。',
    lvup: (a, b) => `貓咪們升級了！ Lv.${a} → Lv.${b}`, next: (n) => `▶ 下一關（${n}／${DEMO_STAGES}）`, finish: '▶ 試玩版過關！',
    turns: '回合', retry: '再一次', title: '標題',
    lose: '貓咪們的HP用完了…', loseHelp: '下一次，貓咪們會變強一點', loseBtn: '▶ 再挑戰一次',
    endT: '試玩版過關！', endS: '謝謝你的遊玩！', endH: '完整版還有…',
    endL: ['6個世界、共60關', '22隻貓咪與各自的必殺技', '季節活動與姆啾塔'],
    storeBig: '到 App Store 繼續玩', storeSmall: 'iPhone・iPad／免費下載（含廣告與付費項目）',
    carry: '試玩版的紀錄無法帶到完整版。', other: '請用 iPhone 或 iPad 開啟 App Store 頁面。',
    share: '告訴朋友', shareText: '我通過了貓咪益智遊戲「姆啾喵拼圖」的試玩版🐱', copied: '已複製連結',
    load: '正在呼喚貓咪們…', failed: '有圖片無法載入。請確認網路連線後重新開啟。', toTitle: '🏠 回標題',
  },
  ko: {
    badge: '브라우저 체험판', lead: '쓱쓱 이어서 싸우는\n고양이 퍼즐 RPG', play: '▶ 플레이', cont: (n) => `▶ 이어하기 (${n}/${DEMO_STAGES})`, again: '▶ 다시 플레이',
    free: '무료 · 가입 없음 · 5스테이지', store: 'App Store에서 본편 보기',
    note: '광고와 결제가 없습니다. 기록은 이 브라우저에만 저장됩니다.\n코드와 그림은 AI도 활용해 만들었습니다.',
    lvup: (a, b) => `고양이들이 레벨 업! Lv.${a} → Lv.${b}`, next: (n) => `▶ 다음 (${n}/${DEMO_STAGES})`, finish: '▶ 체험판 클리어!',
    turns: '턴', retry: '다시 하기', title: '타이틀',
    lose: '고양이들의 HP가 다 떨어졌어요…', loseHelp: '다음에는 고양이들이 조금 강해져요', loseBtn: '▶ 다시 도전',
    endT: '체험판 클리어!', endS: '플레이해 주셔서 감사합니다!', endH: '본편에서는…',
    endL: ['6개의 세계, 60개 스테이지', '22마리 고양이와 각자의 필살기', '계절 이벤트와 무규 타워'],
    storeBig: 'App Store에서 이어서 즐기기', storeSmall: 'iPhone·iPad / 기본 무료(광고·인앱 결제 있음)',
    carry: '체험판 기록은 본편으로 이어지지 않습니다.', other: 'App Store 페이지는 iPhone 또는 iPad에서 열어 주세요.',
    share: '친구에게 알리기', shareText: '고양이 퍼즐 「무규네코 퍼즐」 체험판을 클리어했어요🐱', copied: '링크를 복사했어요',
    load: '고양이들을 부르는 중…', failed: '불러오지 못한 그림이 있습니다. 연결을 확인하고 다시 열어 주세요.', toTitle: '🏠 타이틀로',
  },
};
const DT = DEMO_TEXT[LANG] || DEMO_TEXT.en;
document.title = `${tr('むぎゅねこパズル')} ${DT.badge}`;
const nl = (s) => esc(s).replace(/\n/g, '<br>');
const DEMO_FROM = (() => {
  const v = (/[?&]from=([a-z]+)/.exec(location.search) || [])[1] || '';
  return ['note', 'x', 'youtube', 'itch', 'reddit', 'site', 'creator', 'tiktok', 'instagram'].indexOf(v) >= 0 ? v : 'web';
})();
const DEMO_STORE = `https://apps.apple.com/app/apple-store/id6837864184?pt=129260872&ct=demo_${DEMO_FROM}&mt=8`;
const DEMO_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const storeLink = (cls, big) => `<a class="btn ${cls}" href="${DEMO_STORE}" target="_blank" rel="noopener">${big ? `<b>${esc(DT.storeBig)}</b><small>${esc(DT.storeSmall)}</small>` : esc(DT.store)}</a>`;
const Demo = {
  fails: 0, ended: false,
  cleared() { let n = 0; while (n < DEMO_STAGES && S.starOf(n, false) > 0) n++; return n; },
  lvFor(idx) { return S.recLv(idx, false) + (idx > 0 ? 1 : 0) + [0, 3, 8, 14, 22, 32][Math.min(5, this.fails)]; },
  setLevels(idx) { const lv = Math.max(S.lv('white'), this.lvFor(idx)); ['white', 'black', 'mike'].forEach((id) => S.setLv(id, lv)); return lv; },
  start(idx) {
    this.ended = false;
    this.setLevels(idx);
    UI.modal('result', false); UI.modal('pause', false);
    UI.show('battle');
    B.start(idx, false);
  },
  restartAll() {
    try { Object.keys(localStorage).filter((k) => k.indexOf('mgdemo-') === 0).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* noop */ }
    Store.set(KEY.prologue, 1); Store.set(KEY.seen, 1); Store.set(KEY.gift, 1);
    Store.set(KEY.tut, 1);
    this.fails = 0;
    this.start(0);
  },
};
News.load = () => { /* 通信しない */ };
Cloud.maybeAsk = () => { /* 本編だけ */ };
scheduleNotify = () => { /* 本編だけ */ };
maybeAskNotify = () => { /* 本編だけ */ };
maybeShowLogin = () => { /* 本編だけ */ };
maybeShowAdvent = () => { /* 本編だけ */ };
addAdButtons = () => { /* 広告なし */ };
refreshResult = () => { /* 結果の画面は開いたまま変えない */ };
(function addScreen() {
  const sec = document.createElement('section');
  sec.id = 'screen-demo'; sec.className = 'screen';
  sec.innerHTML = '<div class="home-bg"></div><div class="dm-body" id="dmBody"></div>';
  $('#app').insertBefore(sec, $('#toast'));
  const back = $('#modal-pause [data-act="go"]');
  if (back) back.textContent = DT.toTitle;
})();
function catsRow(pose) {
  return `<div class="dm-cats">${['black', 'white', 'mike'].map((id, i) => `<div class="dm-cat ${i === 1 ? 'mid' : ''}">${faceSpr(id, pose, '')}</div>`).join('')}</div>`;
}
function renderDemoTitle() {
  const n = Demo.cleared(), done = n >= DEMO_STAGES;
  const btn = done ? `<button class="btn play big" data-act="demoAgain" type="button">${esc(DT.again)}</button>`
    : `<button class="btn play big" data-act="demoPlay" type="button">${esc(n ? DT.cont(n + 1) : DT.play)}</button>`;
  $('#dmBody').innerHTML = `
    <div class="dm-langs">${LANGS.map((l) => `<button class="dm-lang ${l[0] === LANG ? 'on' : ''}" data-act="setLang" data-lang="${l[0]}" type="button">${esc(l[1])}</button>`).join('')}</div>
    <img class="dm-logo" src="${Assets.files.logo}" alt="${esc(document.title)}">
    <div class="dm-badge">${esc(DT.badge)}</div>
    <p class="dm-lead">${nl(DT.lead)}</p>
    ${catsRow('idle')}
    <div class="dm-dots">${Array.from({ length: DEMO_STAGES }, (_, i) => `<i class="${i < n ? 'on' : ''}">${i + 1}</i>`).join('')}</div>
    ${btn}
    <div class="dm-free">${esc(DT.free)}</div>
    ${storeLink('blue dm-store')}
    <p class="dm-note">${nl(DT.note)}</p>`;
}
function renderDemoEnd() {
  Demo.ended = true;
  UI.modal('result', false);
  UI.show('demo');
  $('#dmBody').innerHTML = `
    <div class="dm-endt puffy">${esc(DT.endT)}</div>
    <p class="dm-lead one">${esc(DT.endS)}</p>
    ${catsRow('joy')}
    <div class="card dm-card"><b>${esc(DT.endH)}</b><ul>${DT.endL.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
    ${storeLink('play dm-big', true)}
    <p class="dm-note">${esc(DT.carry)}${DEMO_IOS ? '' : '<br>' + esc(DT.other)}</p>
    <div class="dm-row">
      <button class="btn green" data-act="demoShare" type="button">${esc(DT.share)}</button>
      <button class="btn gray" data-act="demoAgain" type="button">${esc(DT.again.replace('▶ ', ''))}</button>
    </div>`;
  SFX.win();
}
const demoShowBase = UI.show;
UI.show = function (name) {
  const to = name === 'battle' ? 'battle' : 'demo';
  demoShowBase.call(UI, to);
  if (to === 'demo') { $('#toast').classList.remove('show'); renderDemoTitle(); }
};
const demoStartBase = B.start;
B.start = function (idx, hard, opt) { demoStartBase.call(B, idx, hard, opt); B.chal = null; };
UI.showResult = function (res) {
  UI.lastResult = res;
  const title = tr('ざんねん…');
  if (!res.win) {
    Demo.fails++;
    $('#rsBody').innerHTML = `
      <div class="rs-title puffy lose">${title}</div>
      <div class="rs-sub">STAGE ${STAGES[res.idx].label} ${esc(STAGES[res.idx].name)}</div>
      <div class="rs-lose">${esc(DT.lose)}<br><b>${esc(DT.loseHelp)}</b></div>
      <div class="rs-btns">
        <button class="btn play" data-act="demoStage" data-idx="${res.idx}" type="button">${esc(DT.loseBtn)}</button>
        <div class="rs-row"><button class="btn gray" data-act="go" data-to="home" type="button"><i>🏠</i>${esc(DT.title)}</button></div>
      </div>`;
    UI.modal('result', true);
    return;
  }
  const last = res.idx >= DEMO_STAGES - 1;
  const from = S.lv('white');
  Demo.fails = 0;
  const to = last ? from : Math.max(from, Demo.lvFor(res.idx + 1));
  $('#rsBody').innerHTML = `
    <div class="rs-title puffy win">STAGE CLEAR!!</div>
    <div class="rs-sub">STAGE ${STAGES[res.idx].label} ${esc(STAGES[res.idx].name)}</div>
    <div class="rs-stars">${[0, 1, 2].map((i) => `<span class="${i < res.stars ? 'on' : ''}" style="animation-delay:${0.15 + i * 0.25}s">★</span>`).join('')}</div>
    <div class="rs-stats">
      <div><i>✨</i><span>${tr('最大チェイン数')}</span><b>${res.maxChain}</b></div>
      <div><i>💥</i><span>${tr('ボム爆発数')}</span><b>${res.bombs}</b></div>
      <div><i>🐾</i><span>${esc(DT.turns)}</span><b>${res.turns}</b></div>
    </div>
    ${to > from ? `<div class="dm-lv">${esc(DT.lvup(from, to))}</div>` : ''}
    <div class="rs-btns">
      <button class="btn play" data-act="${last ? 'demoEnd' : 'demoStage'}" data-idx="${res.idx + 1}" type="button">${esc(last ? DT.finish : DT.next(res.idx + 2))}</button>
      <div class="rs-row">
        <button class="btn blue" data-act="demoStage" data-idx="${res.idx}" type="button"><i>🔄</i>${esc(DT.retry)}</button>
        <button class="btn gray" data-act="go" data-to="home" type="button"><i>🏠</i>${esc(DT.title)}</button>
      </div>
    </div>`;
  UI.modal('result', true);
  setTimeout(() => SFX.coin(), 300);
};
ACT.demoPlay = () => Demo.start(Math.min(Demo.cleared(), DEMO_STAGES - 1));
ACT.demoStage = (d) => Demo.start(clamp(Number(d.idx) || 0, 0, DEMO_STAGES - 1));
ACT.demoAgain = () => Demo.restartAll();
ACT.demoEnd = () => renderDemoEnd();
ACT.demoShare = () => {
  const url = location.origin + location.pathname + '?from=site';
  if (navigator.share) { navigator.share({ text: DT.shareText, url }).catch(() => { /* キャンセル */ }); return; }
  if (navigator.clipboard) navigator.clipboard.writeText(DT.shareText + ' ' + url).then(() => UI.toast(DT.copied), () => { /* noop */ });
};
(function () {
  const el = $('#loadText');
  if (el) el.textContent = DT.load;
  const load = Assets.load.bind(Assets);
  Assets.load = async (fn) => { await load(fn); if (Assets.failed.length) UI.toast(DT.failed, 6000); };
})();
