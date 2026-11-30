'use strict';
const LV_MAX = 50;
const LV_COST_LATE_FROM = 30, LV_COST_LATE_STEP = 25;
const lvCost = (lv) => 150 + lv * 10 + (lv >= LV_COST_LATE_FROM ? (lv - LV_COST_LATE_FROM + 1) * LV_COST_LATE_STEP : 0);
const WORLD_GATE_STARS = 20;
const LV_CAP_STEP = 10;
const CAP_COST = { 10: 3, 20: 5, 30: 8, 40: 12 };
const capCost = (cap) => CAP_COST[cap] || 12;
const MATA_GEM = 10;
const PER_CAT = 100;
const WEAK_MUL = 1.5;
const STUN_MUL = 1.5;
const NORMAL_BOSS_HP = 0.72;
const FIRST_WORLD_BOSS_HP = 0.65;
const NORMAL_BOSS_ATK = 0.85;
const FIRST_WORLD_BOSS_ATK = 0.8;
const EVENT_BOSS_HP = 0.65, EVENT_BOSS_ATK = 0.8;
const SHIELD_NEED_NORMAL = 6;
const BREAK_MUL = 1.5;
const SHIELD_NEED = 8;
const SHIELD_NEED_SMALL = 5;
const SHIELD_STUN_CHANCE = 0.25;
const TOWER_SHIELD_FROM = 20;
const SHIELD_WRONG = 0.25;
const CAN_FISH = 25;
const CAN_GAUGE = 25;
const GAUGE_PER_CAT = 4;
const GACHA_FISH = 300;
const GACHA_GEM = 100;
const PITY_AT = 10;
const PLUS_MAX = 10;
const DUPE_REWARD = { 1: { fish: 150 }, 2: { fish: 300 }, 3: { gems: 20, mata: 1 }, 4: { gems: 50, mata: 2 } };
const LOGIN_BONUS = [
  { fish: 200 }, { gems: 10 }, { fish: 400 }, { gems: 20 }, { fish: 600 }, { gems: 30 }, { gems: 100, big: true },
];
const LATE_FISH_BONUS = 0.25;
const lateFishMul = (idx) => 1 + LATE_FISH_BONUS * Math.max(0, idx - 29) / 30;
const RANK_MAX = 99;
const rankNeed = (r) => 50 + r * 25;
const RANK_GEMS = 20;
const RANK_GEMS_BIG = 100;
const rankFish = (r) => 100 + r * 20;
const CONTINUE_GEMS = 10;
const FIRST_STAR3_GEMS = 10;
const DMG_PER_TURN = 2600;
const TURNS_EARLY = [4, 6, 8, 9, 10, 10, 11, 11, 12, 12];
const TURNS_TARGET = 14;
const REC_LV_STEP = 49 / 59;
const REC_ATK_GROW = 0.06 * REC_LV_STEP;
const WAVE_HP = [1, 1.35, 5];
const HARD_HP = 0.9;
const ENEMY_ATK_BASE = 260;
const ENEMY_ATK_RAND = 140;
const ENEMY_ATK_GROW = REC_ATK_GROW;
const HARD_ATK = 1.0;
const hardSyncIdx = (lv) => Math.max(0, Math.min(STAGES_PER_WORLD * 6 - 1, (lv - 6) / REC_LV_STEP));
function enemyHpBase(idx, hard) {
  const turns = idx < TURNS_EARLY.length ? TURNS_EARLY[Math.floor(idx)] : TURNS_TARGET;
  const sum = WAVE_HP.reduce((a, m) => a + m, 0);
  return DMG_PER_TURN * (1 + REC_ATK_GROW * idx) * turns / sum * (hard ? HARD_HP : 1);
}
function enemyAtkMul(idx, hard) { return (1 + ENEMY_ATK_GROW * idx) * (hard ? HARD_ATK : 1); }
const CATS = [
  { id: 'white',  name: tr('しらたま'),         star: 1, rare: false, blurb: tr('おもちみたいにふわふわ。おひるねが大すき。') },
  { id: 'black',  name: tr('くろまめ'),         star: 1, rare: false, blurb: tr('あまえんぼうで食いしんぼう。ごはんの音に敏感。') },
  { id: 'mike',   name: tr('みけぽん'),         star: 1, rare: false, blurb: tr('せまい所が大すきなマイペース猫。') },
  { id: 'chacha', name: tr('ちゃちゃまる'),     star: 2, rare: false, blurb: tr('のんびり屋の茶トラ。赤いバンダナがじまん。') },
  { id: 'gold',   name: tr('きんたろう'),       star: 2, rare: false, blurb: tr('しあわせを呼ぶと言われる、まんまるの福猫。') },
  { id: 'milk',   name: tr('みるく'),           star: 2, rare: false, blurb: tr('ミルクが大すきなおっとり猫。耳がちょっと折れてる。') },
  { id: 'ebi',    name: tr('えび天にゃん'),     star: 3, rare: true,  blurb: tr('サクサクの衣をまとった、ごちそう系の食いしん坊。') },
  { id: 'ninja',  name: tr('肉球忍者にゃん'),   star: 3, rare: true,  blurb: tr('肉球の額当てがトレードマーク。足音ゼロで走る。') },
  { id: 'king',   name: tr('ゴールデン王様にゃん'), star: 4, rare: true, blurb: tr('マントがお似合いの、ふんぞり返った王様。') },
  { id: 'ufo',    name: tr('UFOこたつにゃん'),  star: 4, rare: true,  blurb: tr('こたつごと宇宙から来た。ぬくぬくパワー全開。') },
  { id: 'sakura', name: tr('さくらもち'),       star: 1, rare: false, sheet: 'newcats', blurb: tr('春が大すきなおっとりさん。いつもいい匂いがする。') },
  { id: 'ohagi',  name: tr('おはぎ'),           star: 1, rare: false, sheet: 'newcats', blurb: tr('しっかり者のハチワレ。みんなのおやつ係。') },
  { id: 'potato', name: tr('ぽてと'),           star: 1, rare: false, sheet: 'newcats', blurb: tr('食べるのと転がるのが得意。止まれない。') },
  { id: 'saba',   name: tr('さばお'),           star: 2, rare: false, sheet: 'newcats', blurb: tr('海にあこがれる見習い水兵。でも泳げない。') },
  { id: 'fuwari', name: tr('ふわり'),           star: 2, rare: false, sheet: 'newcats', blurb: tr('ふわふわのお姫さま。いつも優雅にティータイム。') },
  { id: 'komugi', name: tr('こむぎ'),           star: 2, rare: false, sheet: 'newcats', blurb: tr('早起きのパン屋さん。焼きたてを配るのが生きがい。') },
  { id: 'wizard', name: tr('まほうつかいにゃん'), star: 3, rare: true, sheet: 'newrare', blurb: tr('自称・大魔法使い。失敗も多いけど、ここぞで決める。') },
  { id: 'snow',   name: tr('ゆきだるまにゃん'), star: 3, rare: true,  sheet: 'newrare', blurb: tr('寒がりなのに雪が大すき。冬の主役。') },
  { id: 'angel',  name: tr('てんしにゃん'),     star: 4, rare: true,  sheet: 'newrare', blurb: tr('みんなを見守るやさしい天使。おやつの時間はゆずらない。') },
  { id: 'dragon', name: tr('ドラゴンにゃん'),   star: 4, rare: true,  sheet: 'newrare', blurb: tr('最強をめざす熱血ねこ。くしゃみをすると火が出る。') },
  { id: 'raijin', name: tr('かみなりさまにゃん'), star: 4, rare: true, sheet: 'newrare2', blurb: tr('雲に乗って太鼓をたたく、にぎやかなかみなりさま。') },
  { id: 'kaito',  name: tr('怪盗ムーンにゃん'), star: 4, rare: true,  sheet: 'newrare2', blurb: tr('満月の夜にあらわれる、気取った怪盗。') },
  { id: 'santa',  name: tr('サンタしらたま'), star: 3, rare: true, sheet: 'santa', limited: true, blurb: tr('年に一度だけサンタになるしらたま。プレゼントを配るのが大すき。') },
  { id: 'shishi', name: tr('ししまい くろまめ'), star: 3, rare: true, sheet: 'shishi', limited: true, blurb: tr('お正月だけ獅子舞をかぶるくろまめ。頭をかんで福を配る。') },
];
const STARTER_CATS = ['white', 'black', 'mike', 'chacha', 'gold', 'milk'];
const COLOR_GAUGE_MUL = 2;
const COLOR_ATK_BONUS = 0.2;
const LEADER_START_GAUGE = 50;
const BOMB_GAUGE = 1;
const BOMB_CHAIN_MUL = 1.25;
const FEVER_N = 10;
const FEVER_DMG = 1.5;
const FEVER_TURNS = 2;
const FEVER_ATK = 1.3;
const CHAIN_CAP = 15;
const SKILLS = {
  nap:     { name: tr('おひるねもちもち'),     icon: '💤', desc: tr('HPを35%回復して、ねむっているねこを全部起こす') },
  snack:   { name: tr('つまみぐい'),           icon: '🥫', desc: tr('盤面の缶詰を全部開けて、ほかの2匹のゲージ+20%') },
  box:     { name: tr('はこいりダイブ'),       icon: '📦', desc: tr('ランダムな4マスを金魚ボムに変える') },
  punch:   { name: tr('ねこパンチ連打'),       icon: '👊', desc: tr('赤いねこを全部消して、1匹ごとに大ダメージ') },
  coin:    { name: tr('まねきの小判'),         icon: '💰', desc: tr('黄色いねこ3匹をレインボー肉球ボムに変える。1回目に使ったときは、このバトルのお魚も2倍') },
  barrier: { name: tr('ミルクバリア'),         icon: '🍼', desc: tr('敵の攻撃を2回まで防ぐ（きゅうり・ねむり・しかけも防ぐ）') },
  tempura: { name: tr('サクサク天ぷらバースト'), icon: '🍤', desc: tr('盤面の真ん中の3行を一気に消して大ダメージ') },
  shadow:  { name: tr('かげぶんしん'),         icon: '🌀', desc: tr('ランダムな10マスを消す。敵のシールドを一撃で割る') },
  order:   { name: tr('王様の号令'),           icon: '⚜️', desc: tr('3ターンのあいだ、全員の攻撃力が2倍') },
  warp:    { name: tr('こたつワープ'),         icon: '🛸', desc: tr('ほかの色のねこの多くを、盤面でいちばん多い色に変える') },
  petal:   { name: tr('さくらふぶき'),         icon: '🌸', desc: tr('ランダムな8匹を、赤いねこに変える') },
  cross:   { name: tr('ハチワレクロス'),       icon: '✚', desc: tr('盤面の真ん中の縦1列と横1列を、十字に消す') },
  roll:    { name: tr('ころころボディプレス'), icon: '🥔', desc: tr('ランダムな2か所で、3×3を押しつぶす') },
  wave:    { name: tr('おおなみザブーン'),     icon: '🌊', desc: tr('一番下の2行を消して、敵の攻撃を1ターン遅らせる') },
  tea:     { name: tr('おひめさまのティータイム'), icon: '🫖', desc: tr('HPを20%回復して、2ターンのあいだ受けるダメージ半分') },
  bread:   { name: tr('ふわふわ食パン'),       icon: '🍞', desc: tr('盤面のじゃまもの（きゅうり・あわ・草・クリーム・ばくだん）を全部消して、ねむっているねこも起こす。消した数だけお魚がもらえる') },
  magic:   { name: tr('ねこねこマジック'),     icon: '🪄', desc: tr('ランダムなねこ3匹を、レインボー肉球ボムに変える') },
  freeze:  { name: tr('ゆきだるまフリーズ'),   icon: '☃️', desc: tr('青いねこを全部消して、敵を2ターン凍らせる') },
  wing:    { name: tr('てんしのはね'),         icon: '👼', desc: tr('HPを全回復。このバトルで1回だけ、やられてもHP30%で復活') },
  breath:  { name: tr('ドラゴンブレス'),       icon: '☄️', desc: tr('盤面の上から4行を一気に消して、特大ダメージ') },
  thunder: { name: tr('いなずまドーン'),       icon: '🌩️', desc: tr('ランダムな縦3列を消して大ダメージ。敵を1ターン気絶させる（攻撃しない・ダメージ×1.5）') },
  gift:    { name: tr('プレゼントばらまき'),   icon: '🎁', desc: tr('ランダムなねこ3匹をレインボー肉球ボムに変えて、HPを15%回復') },
  moon:    { name: tr('月夜のいただき'),       icon: '🎩', desc: tr('紫のねこを全部消して、敵のシールドを割る。3ターンのあいだ敵の攻撃力が半分。1回目に使ったときは、このバトルのお魚+30%') },
  gaburi:  { name: tr('福まねきの がぶり'),   icon: '🦁', desc: tr('黄色のねこを全部消して攻撃し、HPを20%回復') },
};
const CAT_KIT = {
  white: { color: 'blue', skill: 'nap' },     black: { color: 'purple', skill: 'snack' },
  mike: { color: 'green', skill: 'box' },     chacha: { color: 'red', skill: 'punch' },
  gold: { color: 'yellow', skill: 'coin' },   milk: { color: 'blue', skill: 'barrier' },
  ebi: { color: 'red', skill: 'tempura' },    ninja: { color: 'purple', skill: 'shadow' },
  king: { color: 'yellow', skill: 'order' },  ufo: { color: 'green', skill: 'warp' },
  sakura: { color: 'red', skill: 'petal' },   ohagi: { color: 'yellow', skill: 'cross' },
  potato: { color: 'green', skill: 'roll' },  saba: { color: 'blue', skill: 'wave' },
  fuwari: { color: 'purple', skill: 'tea' },  komugi: { color: 'yellow', skill: 'bread' },
  wizard: { color: 'purple', skill: 'magic' }, snow: { color: 'blue', skill: 'freeze' },
  angel: { color: 'green', skill: 'wing' },   dragon: { color: 'red', skill: 'breath' },
  raijin: { color: 'blue', skill: 'thunder' }, kaito: { color: 'purple', skill: 'moon' },
  santa: { color: 'red', skill: 'gift' },     shishi: { color: 'yellow', skill: 'gaburi' },
};
const LEADER = {
  white:  { name: tr('ひなたぼっこ'),     desc: tr('毎ターン、HPが2%回復'),                        regen: 0.02 },
  black:  { name: tr('はらぺこパワー'),   desc: tr('スキルゲージのたまりが1.15倍'),                gauge: 1.15 },
  mike:   { name: tr('みどりの箱入り'),   desc: tr('緑ねこの攻撃が1.3倍'),                         color: 'green', colorMul: 1.3 },
  chacha: { name: tr('熱血リーダー'),     desc: tr('赤ねこの攻撃が1.4倍'),                         color: 'red', colorMul: 1.4 },
  gold:   { name: tr('福まねき'),         desc: tr('バトルでもらえるお魚が1.5倍'),                 fish: 1.5 },
  milk:   { name: tr('ミルクのまくら'),   desc: tr('敵から受けるダメージが15%へる'),               guard: 0.15 },
  ebi:    { name: tr('あげたてサクサク'), desc: tr('4匹つなぐだけで金魚ボムができる'),             fishAt: 4 },
  ninja:  { name: tr('しのびの目'),       desc: tr('シールドを割るのに必要な数が4匹へる'),   shieldLess: 4 },
  king:   { name: tr('王様のカリスマ'),   desc: tr('全員の攻撃が1.25倍'),                          atk: 1.25 },
  ufo:    { name: tr('ぬくぬくチェイン'), desc: tr('チェインのボーナスが1.5倍'),                   chain: 0.06 },
  sakura: { name: tr('はるのぽかぽか'),   desc: tr('最大HPが1.15倍'),                              hp: 1.15 },
  ohagi:  { name: tr('おやつ係'),         desc: tr('黄色ねこの攻撃が1.3倍'),                       color: 'yellow', colorMul: 1.3 },
  potato: { name: tr('ごろごろ爆弾'),     desc: tr('ボムの威力が1.3倍'),                           bombMul: 1.3 },
  saba:   { name: tr('うみの男'),         desc: tr('青ねこの攻撃が1.4倍'),                         color: 'blue', colorMul: 1.4 },
  fuwari: { name: tr('優雅なひととき'),   desc: tr('紫ねこの攻撃が1.4倍'),                         color: 'purple', colorMul: 1.4 },
  komugi: { name: tr('やきたてのにおい'), desc: tr('サポートの2匹も、必殺技ゲージが30%たまった状態でスタート'),         startGauge: 30 },
  wizard: { name: tr('ひらめき魔法'),     desc: tr('6匹つなぐとレインボー肉球ボムができる'),       rainbowAt: 6 },
  snow:   { name: tr('こおりの見切り'),   desc: tr('弱点ダメージの倍率が+0.5'),                    weakAdd: 0.5 },
  angel:  { name: tr('てんしの加護'),     desc: tr('最大HPが1.2倍＋毎ターンHPが3%回復'),           hp: 1.2, regen: 0.03 },
  dragon: { name: tr('ドラゴンのいかり'), desc: tr('全員の攻撃が1.15倍。HPが半分以下なら1.5倍'),   atk: 1.15, pinch: 1.3 },
  raijin: { name: tr('かみなり連鎖'),     desc: tr('8匹つなぐだけでFEVER!!　フィーバー中の攻撃がさらに1.2倍'), feverAt: 8, feverAtk: 1.2 },
  kaito:  { name: tr('ねらいはお宝'),     desc: tr('ボスとタワーの番人へのダメージが1.35倍'),       bossMul: 1.35 },
  santa:  { name: tr('クリスマスの奇跡'), desc: tr('毎ターン、HPが2%回復＋スキルゲージのたまりが1.1倍'), regen: 0.02, gauge: 1.1 },
  shishi: { name: tr('おめでたい年明け'), desc: tr('全員の攻撃が1.1倍＋バトルでもらえるお魚が1.2倍'), atk: 1.1, fish: 1.2 },
};
const CAT_PROFILE = {
  white:  { persona: tr('のんびり屋で、1日の半分は寝ている。みんなの癒やし係'), likes: tr('日だまり、ふかふかの毛布'), hobby: tr('ひなたぼっこの場所さがし'), line: tr('むにゃ…あと5分だけ…') },
  black:  { persona: tr('食いしんぼうの甘えんぼう。ごはんの音がすると0.1秒で現れる'), likes: tr('煮干し、缶詰を開ける音'), hobby: tr('冷蔵庫の前で待つこと'), line: tr('それ、ひとくちちょうだい！') },
  mike:   { persona: tr('マイペースでせまい所が大好き。気づくと箱に入っている'), likes: tr('段ボール箱、紙袋'), hobby: tr('箱のサイズくらべ'), line: tr('ここ、ぴったりなんだよね') },
  chacha: { persona: tr('元気いっぱいの熱血リーダー。考えるより先に体が動く'), likes: tr('追いかけっこ、朝ごはん'), hobby: tr('朝のランニング'), line: tr('よーし、いっくぞー！') },
  gold:   { persona: tr('おおらかで商売上手。いるだけでお魚が集まってくる'), likes: tr('ぴかぴかのもの、お祭り'), hobby: tr('小判みがき'), line: tr('福がきますよ〜') },
  milk:   { persona: tr('泣き虫の甘えんぼう。でも、仲間を守るときだけは誰より強い'), likes: tr('あたたかいミルク、だっこ'), hobby: tr('ミルク瓶あつめ'), line: tr('みんなは、わたしがまもるの') },
  ebi:    { persona: tr('目立ちたがりのお調子者。自分をごちそうだと思っている'), likes: tr('揚げたての音、拍手'), hobby: tr('衣のおしゃれ研究'), line: tr('サクッと決めちゃうよ！') },
  ninja:  { persona: tr('クールで無口。でも本当はかまってほしい'), likes: tr('夜の屋根の上、なでられること（ひみつ）'), hobby: tr('手裏剣の的あて'), line: tr('…ニン') },
  king:   { persona: tr('いばっているけど涙もろい。家来（みんな）が大好き'), likes: tr('ほめられること、ふかふかの玉座'), hobby: tr('王冠みがき'), line: tr('余についてまいれ！…ぐすっ') },
  ufo:    { persona: tr('好奇心いっぱいの宇宙ねこ。でも、こたつに入ると動かなくなる'), likes: tr('こたつ、みかん、地球のテレビ'), hobby: tr('みかんの皮むき（1枚につなげてむく）'), line: tr('ここ、あったかいねぇ') },
  sakura: { persona: tr('春が大好きな、ぽかぽか笑顔の子。いつもいい匂いがする'), likes: tr('お花見、和菓子'), hobby: tr('押し花づくり'), line: tr('ほわぁ…いい季節だねぇ') },
  ohagi:  { persona: tr('しっかり者のお姉さん。みんなのおやつを管理している'), likes: tr('あんこ、整理整とん'), hobby: tr('おやつの在庫チェック'), line: tr('ちゃんと並んでね！') },
  potato: { persona: tr('食べるのと転がるのが得意。一度転がると止まれない'), likes: tr('ポテトチップス、坂道'), hobby: tr('坂道ころころ'), line: tr('ころころ〜っと、いっくよ〜') },
  saba:   { persona: tr('海にあこがれる見習い水兵。でも泳げない'), likes: tr('船の絵本、さば缶'), hobby: tr('船のもけいづくり'), line: tr('ヨーソロー！…泳ぐのは無理！') },
  fuwari: { persona: tr('ちょっぴりおすましなお姫さま。本当はさみしがり屋'), likes: tr('紅茶、レースのクッション'), hobby: tr('ていねいな毛づくろい'), line: tr('あら、ごきげんよう') },
  komugi: { persona: tr('早起きのパン屋さん。焼きたてを配るのが生きがい'), likes: tr('パンの焼ける匂い、早起き'), hobby: tr('新作パンの研究'), line: tr('焼きたて、できたよ〜！') },
  wizard: { persona: tr('自称・大魔法使い。失敗も多いけど、ここぞで決める'), likes: tr('古い本、流れ星'), hobby: tr('呪文の練習（よくかむ）'), line: tr('にゃにゃんと、ちちんぷいぷい！') },
  snow:   { persona: tr('寒がりなのに雪が大好き。冬の主役'), likes: tr('雪合戦、あったかいココア'), hobby: tr('雪だるまづくり'), line: tr('さむいけど…たのしい！') },
  angel:  { persona: tr('みんなを見守るやさしい天使。おやつの時間はゆずらない'), likes: tr('雲のベッド、ハープの音'), hobby: tr('ハープの演奏'), line: tr('だいじょうぶ、ついてるよ') },
  dragon: { persona: tr('最強をめざす熱血ねこ。くしゃみをすると、なぜか火が出る'), likes: tr('強いもの、あったかい場所'), hobby: tr('火加減の練習'), line: tr('ガオー！…じゃなくて、にゃおー！') },
  raijin: { persona: tr('大きな音を出すのは大すきなのに、自分の雷はこわい'), likes: tr('太鼓、夕立のあとのにおい'), hobby: tr('雲の上でおひるね'), line: tr('ゴロゴロ…あ、これはのどの音にゃ') },
  kaito:  { persona: tr('いつも気取っているけど、ぬすむのは「みんなの笑顔」だけ（と言っている）'), likes: tr('満月の夜、ぴかぴかのもの'), hobby: tr('変装（すぐばれる）'), line: tr('今宵のお宝、いただきにゃ') },
  santa:  { persona: tr('クリスマスの夜だけ、がんばって早起きするしらたま。プレゼントを配りおわると、そのまま袋の中で寝てしまう'), likes: tr('プレゼントの包み紙、あったかい暖炉'), hobby: tr('プレゼントのリボン結び'), line: tr('メリークリスマス…むにゃ…') },
  shishi: { persona: tr('お正月だけ獅子舞をかぶるくろまめ。「頭をかむと縁起がいい」と聞いて、みんなの頭を（やさしく）かみに来る'), likes: tr('おぞうに、おもち'), hobby: tr('獅子舞の練習（すぐおなかがすく）'), line: tr('がぶっ！…今年もいいことあるよ') },
};
const CAT_PROFILE2 = {
  white:  { bday: [2, 22], friend: 'black', why: tr('いつもとなりでおひるねする、やさしい相棒'), pets: [tr('ふにゃ…そこ、きもちいい…'), tr('なでなでされると、ねむくなっちゃう')] },
  black:  { bday: [10, 31], friend: 'white', why: tr('ごはんをいっしょに食べる、いちばんの友だち'), pets: [tr('なでてくれたら、おやつもほしいな'), tr('ごろごろ…もっと、もっと！')] },
  mike:   { bday: [6, 6], friend: 'potato', why: tr('ころがってくるのを、箱でキャッチしてあげている'), pets: [tr('箱の外でなでられるのも、わるくないね'), tr('…もうちょっとだけ、いいよ')] },
  chacha: { bday: [8, 8], friend: 'dragon', why: tr('どっちが強いか、毎日勝負しているライバル'), pets: [tr('へへっ、元気100倍だ！'), tr('よーし、次のバトルもがんばるぞ！')] },
  gold:   { bday: [1, 1], friend: 'king', why: tr('王様の小判の管理をまかされている'), pets: [tr('なでると、福がたまりますよ〜'), tr('きみには、とくべつに福のおまけ！')] },
  milk:   { bday: [5, 10], friend: 'king', why: tr('小さいころ助けてくれた、あこがれの王様'), pets: [tr('えへへ…だっこもしてほしいな'), tr('あったかい手…ミルクみたい')] },
  ebi:    { bday: [7, 15], friend: 'komugi', why: tr('パン粉をわけてもらっている、ごちそう仲間'), pets: [tr('サクサクの衣、こわさないでね！'), tr('拍手も、もっとちょうだい！')] },
  ninja:  { bday: [2, 2], friend: 'ohagi', why: tr('こっそりおやつをくれる、ないしょの友だち'), pets: [tr('…べつに、うれしくなど…ない…ニン'), tr('…もう少しだけ、つづけてもよい')] },
  king:   { bday: [11, 11], friend: 'milk', why: tr('いちばん大切な家来…いや、家族'), pets: [tr('う、うむ…くるしゅうない'), tr('余をなでるとは…ほめてつかわす！')] },
  ufo:    { bday: [12, 1], friend: 'snow', why: tr('こたつが苦手なのに、なぜかいつもとなりにいる'), pets: [tr('地球のなでなで、さいこう〜'), tr('ぬくぬく…ここに住もうかな')] },
  sakura: { bday: [4, 1], friend: 'fuwari', why: tr('お花見とお茶会を、いっしょに楽しむ仲'), pets: [tr('ほわぁ…はるの風みたい'), tr('いい匂い、うつしてあげるね')] },
  ohagi:  { bday: [9, 23], friend: 'black', why: tr('おやつを食べすぎないよう、いつも見はっている'), pets: [tr('もう、しょうがないなぁ…ちょっとだけよ'), tr('ありがと。きみも、がんばってるね')] },
  potato: { bday: [10, 5], friend: 'ebi', why: tr('どっちが揚げものとして人気か、張り合っている'), pets: [tr('なでられると、ころがりたくなる〜'), tr('おなかも、なでていいよ〜')] },
  saba:   { bday: [7, 20], friend: 'black', why: tr('さば缶を分けあう、食いしんぼう仲間'), pets: [tr('ヨーソロー！元気が出たであります！'), tr('いつか、いっしょに海へ行こう！')] },
  fuwari: { bday: [3, 3], friend: 'sakura', why: tr('毎日いっしょにお茶をのむ、親友'), pets: [tr('あら…なでるなら、やさしくね'), tr('…ほんとうは、とってもうれしいの')] },
  komugi: { bday: [4, 12], friend: 'milk', why: tr('焼きたてパンとミルクで、毎朝いっしょに朝ごはん'), pets: [tr('ふわふわ、パンの生地みたいでしょ？'), tr('お礼に、あとでパンを焼くね！')] },
  wizard: { bday: [10, 13], friend: 'ninja', why: tr('魔法と忍術、どっちがすごいか勝負中'), pets: [tr('にゃにゃん！今のは、なでられる魔法！'), tr('きみの手にも、魔法の力を感じる…！')] },
  snow:   { bday: [12, 24], friend: 'ufo', why: tr('こたつのとなりで、とけないようにがんばっている'), pets: [tr('ちょっと、とけちゃいそう…でもいい！'), tr('ひんやり、きもちいいでしょ？')] },
  angel:  { bday: [12, 25], friend: 'white', why: tr('寝顔を見守るのが、毎日のたのしみ'), pets: [tr('ふふ、天使もなでられるとうれしいの'), tr('きみに、いいことがありますように')] },
  dragon: { bday: [5, 5], friend: 'chacha', why: tr('はじめてできた、本気で戦えるライバル'), pets: [tr('ガオ…ごろごろ…はっ！今のはなし！'), tr('なでられても、強さはかわらないぞ！')] },
  raijin: { bday: [8, 20], friend: 'snow', why: tr('雪と雷で、冬の空をにぎやかにするコンビ'), pets: [tr('ゴロゴロ…これは雷じゃなくて、のどの音！'), tr('もっとなでたら、太鼓をたたいてあげる！')] },
  kaito:  { bday: [9, 15], friend: 'king', why: tr('王冠をねらっているうちに、なかよくなってしまった'), pets: [tr('ふっ…なでるとは、なかなかの腕前'), tr('きみの手…お宝より、あったかいにゃ')] },
  santa:  { bday: [12, 25], friend: 'black', why: tr('トナカイ役をおねがいしたら、キャンディ1本で引き受けてくれた'), pets: [tr('なでてくれたお礼に、プレゼントをあげるね'), tr('ふわぁ…袋の中で、ひとねむりしようかな')] },
  shishi: { bday: [1, 2], friend: 'santa', why: tr('トナカイ役のお礼に、今度はしらたまの頭をかんで福をあげた'), pets: [tr('なでてくれたから、福をおすそわけ！'), tr('獅子頭、ちょっと重いんだよね…')] },
};
const PROFILE_UNLOCK = [
  { plus: 1, key: 'weak',   label: tr('苦手なもの') },
  { plus: 2, key: 'secret', label: tr('ひみつ') },
  { plus: 3, key: 'story',  label: tr('ないしょの話') },
  { plus: 5, key: 'line2',  label: tr('とっておきのセリフ') },
];
const CAT_PROFILE_EX = {
  white:  { weak: tr('目覚まし時計の音'), secret: tr('寝言で、みんなの名前を呼んでいる'), story: tr('昔、迷子になったときに見つけた日だまりを、今でも探している'), line2: tr('みんなといると、よく眠れるんだ') },
  black:  { weak: tr('ピーマン、空っぽのお皿'), secret: tr('おやつを半分、こっそりしらたまにあげている'), story: tr('昔はやせっぽちの野良ねこ。初めてもらった煮干しの味が忘れられない'), line2: tr('ごはんは、みんなで食べるのが一番おいしいね') },
  mike:   { weak: tr('広い部屋のまんなか'), secret: tr('お気に入りの箱が、全部で37個ある'), story: tr('段ボールの中で生まれた。だから箱の中がいちばん落ち着く'), line2: tr('きみも、この箱に入る？') },
  chacha: { weak: tr('じっと待つこと'), secret: tr('実はおばけがこわい'), story: tr('負けて泣いた日から、毎朝走るようになった'), line2: tr('きみがいるから、何回でも立ち上がれる！') },
  gold:   { weak: tr('くもりの日、けちんぼ'), secret: tr('小判は、全部チョコレートでできている'), story: tr('昔、商店街を救った「伝説のまねきねこ」の孫'), line2: tr('きみに出会えたのが、いちばんの福だね') },
  milk:   { weak: tr('かみなり、ひとりぼっち'), secret: tr('ミルク瓶に、みんなとの思い出を集めている'), story: tr('かみなりの夜にひとりで泣いていたら、王様がマントでつつんでくれた。それから「家来」ではなく「家族」と呼んでくれる'), line2: tr('こんどは、わたしがきみをまもるね') },
  ebi:    { weak: tr('しけった衣、冷めること'), secret: tr('衣の中身は、まだ誰にも見せたことがない'), story: tr('お祭りの屋台で生まれ、看板ねこになるのが夢'), line2: tr('きみの前では、いつもアツアツでいたいんだ') },
  ninja:  { weak: tr('鈴の音、くしゃみ'), secret: tr('毎晩、肉球の手入れに1時間かけている'), story: tr('忍びの里を出てきたのは、友だちを作るため'), line2: tr('…きみは、拙者の初めての友だちだ') },
  king:   { weak: tr('ひとりで食べるごはん'), secret: tr('王冠は、みんなが作ってくれた紙の王冠。金色の絵の具でぬってある'), story: tr('もとは野良ねこ。みんなを守るために王様を名乗った'), line2: tr('余の家来…いや、家族よ。ずっとそばにいてくれ') },
  ufo:    { weak: tr('夏、掃除機'), secret: tr('UFOは、こたつのスイッチで動く'), story: tr('地球を調べに来たけれど、こたつが気持ちよくて帰るのを忘れた'), line2: tr('もう、宇宙に帰らなくてもいいかな') },
  sakura: { weak: tr('強い風、花粉'), secret: tr('頭の葉っぱは、毎朝ちがう葉っぱにかえている'), story: tr('桜の木の下で、毎年だれかを待っている'), line2: tr('きみと見る桜が、いちばんきれい') },
  ohagi:  { weak: tr('散らかった部屋、つぶあん派との言い争い'), secret: tr('おやつの在庫ノートの最後のページは、自分のぶん'), story: tr('弟や妹がたくさんいて、みんなの世話をしてきた'), line2: tr('きみも、ちゃんと休まなきゃだめだよ') },
  potato: { weak: tr('のぼり坂、ダイエット'), secret: tr('転がりすぎて、目が回っているときがある'), story: tr('じゃがいも畑でおひるねしていたら、じゃがいもといっしょに収穫されかけた'), line2: tr('きみのところまで、ころころ行くからね！') },
  saba:   { weak: tr('お風呂、深い水たまり'), secret: tr('泳ぐ練習は、洗面器でしている'), story: tr('港で見た大きな船に乗るのが夢'), line2: tr('いつかきみを、船に乗せてあげる！') },
  fuwari: { weak: tr('どろんこ、急ぐこと'), secret: tr('実は、紅茶よりミルクが好き'), story: tr('お城のお姫さまだったけれど、自由を求めて家出した'), line2: tr('あなたとのお茶会が、いちばんの楽しみよ') },
  komugi: { weak: tr('こげたパン、寝坊'), secret: tr('パンの形は、全部ねこの顔にしている'), story: tr('おばあちゃんねこのパン屋さんを継ぐのが夢'), line2: tr('きみのために、特別なパンを焼いたよ') },
  wizard: { weak: tr('早口ことば、ほうき'), secret: tr('魔法の本は、ほとんど絵本'), story: tr('魔法学校を3回落ちたけれど、あきらめなかった'), line2: tr('きみがいると、魔法がうまくいく気がする') },
  snow:   { weak: tr('こたつ（とけちゃう）、夏'), secret: tr('冷凍庫に、去年の雪をとってある'), story: tr('雪の日に作った雪だるまに、ねこの心が宿った'), line2: tr('きみの手、あったかいね') },
  angel:  { weak: tr('ケンカ、苦いお薬'), secret: tr('輪っかは、ときどき落として探している'), story: tr('空の上から、ずっとみんなを見守ってきた'), line2: tr('きみに会うために、空から降りてきたんだよ') },
  dragon: { weak: tr('お風呂、こしょう'), secret: tr('実は、ドラゴンの着ぐるみを着たねこ'), story: tr('小さいころ弱虫だったので、強そうな格好をはじめた'), line2: tr('強くなったのは、きみを守るためだ！') },
  raijin: { weak: tr('おへそを見られること'), secret: tr('雷が鳴ると、こたつにもぐりこんでいる'), story: tr('雲から落ちて、むぎゅタウンに来た。帰り道がわからなくなって、そのまま住んでいる'), line2: tr('きみといると、空よりにぎやかで楽しいにゃ！') },
  kaito:  { weak: tr('明るい朝、くしゃみ（変装がばれる）'), secret: tr('ぬすんだお宝は、全部こっそり持ち主に返している'), story: tr('むかし王様の城で、ぴかぴかの王冠に見とれて怪盗になると決めた'), line2: tr('いちばんのお宝は…きみと過ごす時間にゃ') },
  santa:  { weak: tr('えんとつ（せまくて、つい寝てしまう）'), secret: tr('プレゼントの袋の中には、いつもおひるね用の毛布が入っている'), story: tr('むかし、クリスマスの朝に枕もとのプレゼントを見つけてうれしかったから、今度は自分が配る側になった'), line2: tr('きみへのプレゼントは…ずっといっしょにいること、だよ') },
  shishi: { weak: tr('獅子頭が重くて、前が見えない'), secret: tr('獅子頭の中に、おやつをかくしている'), story: tr('小さいころ獅子舞に頭をかまれて、その年はおやつがたくさんもらえた。だから今度は自分がかんで、みんなに福を配っている'), line2: tr('きみの1年が、おいしいことでいっぱいになりますように') },
};
CATS.forEach((c) => Object.assign(c, CAT_KIT[c.id]));
const CAT_BY_ID = {};
CATS.forEach((c) => { CAT_BY_ID[c.id] = c; });
const SHEETS = {
  cats:    { src: 'cats.webp',                cols: 3, rows: 2 },
  rare:    { src: 'rare_cats.webp',           cols: 2, rows: 2 },
  puyo:    { src: 'puyo_cats.webp',           cols: 3, rows: 2 },
  puyoHappy:   { src: 'puyo_happy.webp',   cols: 3, rows: 2 },
  puyoWorried: { src: 'puyo_worried.webp', cols: 3, rows: 2 },
  puyoSleep:   { src: 'puyo_sleep.webp',   cols: 3, rows: 2 },
  enemies: { src: 'enemies.webp',             cols: 3, rows: 2 },
  enemies2:{ src: 'enemies2.webp',            cols: 3, rows: 2 },
  enemiesHurt:  { src: 'enemies_hurt.webp',  cols: 3, rows: 2 },
  enemies2Hurt: { src: 'enemies2_hurt.webp', cols: 3, rows: 2 },
  bossesHurt:   { src: 'bosses_hurt.webp',   cols: 3, rows: 2 },
  bossXmas:     { src: 'boss_xmas.png',     cols: 2, rows: 1 },
  bossXmasHurt: { src: 'boss_xmas.png',     cols: 2, rows: 1 },
  worldEnemiesA:     { src: 'world_enemies_a.webp',      cols: 4, rows: 2 },
  worldEnemiesB:     { src: 'world_enemies_b.png',      cols: 4, rows: 2 },
  worldEnemiesC:     { src: 'world_enemies_c.png',      cols: 4, rows: 2 },
  worldEnemiesAHurt: { src: 'world_enemies_a_hurt.webp', cols: 4, rows: 2 },
  worldEnemiesBHurt: { src: 'world_enemies_b_hurt.png', cols: 4, rows: 2 },
  worldEnemiesCHurt: { src: 'world_enemies_c_hurt.png', cols: 4, rows: 2 },
  towerBosses:     { src: 'tower_bosses.webp',      cols: 3, rows: 2 },
  towerBossesHurt: { src: 'tower_bosses_hurt.webp', cols: 3, rows: 2 },
  towerBosses2:     { src: 'tower_bosses2.png',      cols: 3, rows: 2 },
  towerBosses2Hurt: { src: 'tower_bosses2_hurt.png', cols: 3, rows: 2 },
  newcats: { src: 'new_cats.webp',            cols: 3, rows: 2 },
  newrare: { src: 'new_rare.png',            cols: 2, rows: 2 },
  newrare2:{ src: 'new_rare2.png',           cols: 2, rows: 1 },
  santa:   { src: 'santa_cat.png',           cols: 1, rows: 1 },
  shishi:  { src: 'shishi_cat.png',          cols: 1, rows: 1 },
  nyEnemies:       { src: 'ny_enemies.webp',   cols: 2, rows: 2 },
  nyEnemiesHurt:   { src: 'ny_enemies.webp',   cols: 2, rows: 2 },
  bossNewyear:     { src: 'boss_newyear.png', cols: 2, rows: 1 },
  bossNewyearHurt: { src: 'boss_newyear.png', cols: 2, rows: 1 },
  gacha:   { src: 'gacha.png',               cols: 3, rows: 2 },
  bosses:  { src: 'bosses.webp',              cols: 3, rows: 2 },
  gimmicks:{ src: 'gimmicks.webp',            cols: 3, rows: 2 },
  fx:      { src: 'puzzle_fx.webp',           cols: 3, rows: 2 },
};
const CELL = {
  cats:    { white: [0, 0], black: [1, 0], mike: [2, 0], chacha: [0, 1], gold: [1, 1], milk: [2, 1] },
  rare:    { ebi: [0, 0], ninja: [1, 0], king: [0, 1], ufo: [1, 1] },
  puyo:    { red: [0, 0], blue: [1, 0], yellow: [2, 0], green: [0, 1], purple: [1, 1], gold: [2, 1] },
  puyoHappy:   { red: [0, 0], blue: [1, 0], yellow: [2, 0], green: [0, 1], purple: [1, 1], gold: [2, 1] },
  puyoWorried: { red: [0, 0], blue: [1, 0], yellow: [2, 0], green: [0, 1], purple: [1, 1], gold: [2, 1] },
  puyoSleep:   { red: [0, 0], blue: [1, 0], yellow: [2, 0], green: [0, 1], purple: [1, 1], gold: [2, 1] },
  enemies: { cuke: [0, 0], puppySleep: [1, 0], puppy: [2, 0], roomba: [0, 1], mouse: [1, 1], yarn: [2, 1] },
  bosses:  { roomba: [0, 0], duck: [1, 0], shiba: [2, 0], crown: [0, 1], cake: [1, 1], star: [2, 1] },
  gimmicks:{ fishGold: [0, 0], can: [1, 0], grass: [2, 0], foam: [0, 1], cream: [1, 1], timer: [2, 1] },
  fx:      { pawRainbow: [0, 0], sleepBubble: [1, 0], bossShield: [2, 0], bossEmblem: [0, 1], shot: [1, 1], megaBlast: [2, 1] },
  enemies2:{ spray: [0, 0], dryer: [1, 0], crow: [2, 0], ghost: [0, 1], mikan: [1, 1], thunder: [2, 1] },
  newcats: { sakura: [0, 0], ohagi: [1, 0], potato: [2, 0], saba: [0, 1], fuwari: [1, 1], komugi: [2, 1] },
  newrare: { wizard: [0, 0], snow: [1, 0], angel: [0, 1], dragon: [1, 1] },
  newrare2:{ raijin: [0, 0], kaito: [1, 0] },
  santa:   { santa: [0, 0] },
  shishi:  { shishi: [0, 0] },
  nyEnemies: { tako: [0, 0], koma: [1, 0] }, nyEnemiesHurt: { tako: [0, 1], koma: [1, 1] },
  bossNewyear: { kagami: [0, 0] }, bossNewyearHurt: { kagami: [1, 0] },
  bossXmas: { star: [0, 0] }, bossXmasHurt: { star: [1, 0] },
  gacha:   { cap1: [1, 0], cap2: [2, 0], cap3: [0, 1], cap4: [1, 1], capOpen: [2, 1] },
};
CELL.worldEnemiesA = { slipper: [0, 0], fan: [1, 0], lint: [2, 0], remote: [3, 0], sponge: [0, 1], soap: [1, 1], shower: [2, 1], oke: [3, 1] };
CELL.worldEnemiesB = { bee: [0, 0], frog: [1, 0], jouro: [2, 0], mole: [3, 0], bat: [0, 1], candle: [1, 1], book: [2, 1], card: [3, 1] };
CELL.worldEnemiesC = { whisk: [0, 0], pudding: [1, 0], donut: [2, 0], candy: [3, 0], alien: [0, 1], meteor: [1, 1], rocket: [2, 1], satellite: [3, 1] };
CELL.worldEnemiesAHurt = CELL.worldEnemiesA; CELL.worldEnemiesBHurt = CELL.worldEnemiesB; CELL.worldEnemiesCHurt = CELL.worldEnemiesC;
CELL.towerBosses = { tsume: [0, 0], clock: [1, 0], carry: [2, 0], collar: [0, 1], clipper: [1, 1], moon: [2, 1] };
CELL.enemiesHurt = CELL.enemies; CELL.enemies2Hurt = CELL.enemies2; CELL.bossesHurt = CELL.bosses; CELL.towerBossesHurt = CELL.towerBosses;
CELL.towerBosses2 = { scale: [0, 0], pill: [1, 0], foil: [2, 0], bell: [0, 1], mirror: [1, 1], star: [2, 1] };
CELL.towerBosses2Hurt = CELL.towerBosses2;
CATS.forEach((c) => {
  SHEETS['f_' + c.id] = { src: 'faces_' + c.id + '.png', cols: 2, rows: 2 };
  CELL['f_' + c.id] = { idle: [0, 0], joy: [1, 0], atk: [0, 1], hurt: [1, 1] };
});
const PIECES = [
  { id: 'red',    name: tr('赤'),   emoji: '🔴', color: '#ff6b6b' },
  { id: 'blue',   name: tr('青'),   emoji: '🔵', color: '#4aa8f0' },
  { id: 'yellow', name: tr('黄'),   emoji: '🟡', color: '#ffb830' },
  { id: 'green',  name: tr('緑'),   emoji: '🟢', color: '#3dbb6a' },
  { id: 'purple', name: tr('紫'),   emoji: '🟣', color: '#b27be0' },
];
const PIECE_BY_ID = {};
PIECES.forEach((p) => { PIECE_BY_ID[p.id] = p; });
const PIECE_IDS = PIECES.map((p) => p.id);
const WORLDS = [
  { name: tr('ぽかぽかリビング'),       emoji: '🛋️', bg: ['#fff1dc', '#ffd9b8'], tile: ['#fff6ea', '#ffe6cc'] },
  { name: tr('ツルツルお風呂場'),       emoji: '🛁', bg: ['#e6f7ff', '#bfe6fb'], tile: ['#f2fbff', '#d9f0fb'] },
  { name: tr('わんぱくガーデン'),       emoji: '🌷', bg: ['#f1fadc', '#cdeea2'], tile: ['#f8fdea', '#e3f4c4'] },
  { name: tr('真夜中のキャット城'),     emoji: '🏰', bg: ['#e3dcf6', '#b3a5de'], tile: ['#f1ecfb', '#d9d0f0'] },
  { name: tr('あま〜いお菓子キッチン'), emoji: '🍰', bg: ['#ffe6f1', '#ffbfdc'], tile: ['#fff2f8', '#ffdcec'] },
  { name: tr('星空の宇宙ステーション'), emoji: '🚀', bg: ['#d3dcf8', '#93a6e6'], tile: ['#e8eefc', '#ccd7f4'] },
];
WORLDS.forEach((w, i) => { w.img = 'battle_bg_' + (i + 1) + '.jpg'; });
const STAGE_NAMES = [
  tr('ひなた'), tr('ぬけみち'), tr('おひるね'), tr('ソファ'), tr('まどべ'), tr('クッション'), tr('ラグの迷路'), tr('本だな'), tr('キャットタワー'), tr('リビングの王'),
  tr('あわぶろ'), tr('すべり台'), tr('ゆけむり'), tr('せっけん'), tr('湯ぶね'), tr('シャワー'), tr('アヒル池'), tr('タイル'), tr('ぽかぽか湯'), tr('大浴場'),
  tr('しばふ'), tr('かぜの庭'), tr('ジャンプ'), tr('じょうろ'), tr('お花'), tr('花のトンネル'), tr('木かげ'), tr('ブランコ'), tr('花のアーチ'), tr('庭のおく'),
  tr('星の廊下'), tr('月の門'), tr('しんえい'), tr('ろうそく'), tr('ねこの城'), tr('ひみつの階段'), tr('宝物庫'), tr('鏡の間'), tr('塔のてっぺん'), tr('玉座'),
  tr('マシュマロ'), tr('ハチミツ'), tr('クッキー'), tr('プリン'), tr('ケーキ'), tr('ドーナツ'), tr('マカロン'), tr('チョコの川'), tr('パフェ'), tr('お菓子の王国'),
  tr('打ち上げ'), tr('星座'), tr('ワープ'), tr('流れ星'), tr('月面'), tr('土星の輪'), tr('銀河'), tr('ブラックホール'), tr('宇宙港'), tr('ほしのはて'),
];
const STAGES_PER_WORLD = 10;
const STAGE_RULES = [null, null, 'turns', null, null, 'halfHp', 'color', null, 'turns', null];
const RULE_INFO = {
  turns:  { icon: '⏱', name: tr('ターン制限'), desc: (st) => tr`${st.turnLimit}ターン以内に倒そう！` },
  halfHp: { icon: '💔', name: tr('ピンチスタート'), desc: () => tr('HPが半分からスタート！') },
  color:  { icon: '🔘', name: tr('1色だけ有効'), desc: () => tr('決められた色のねこだけが大ダメージ！') },
};
const TURN_LIMIT = 20;
const RULE_COLOR_OTHER = 0.35;
const RULE_HP_EASE = 0.85;
const BOSS2_HP = 1.1;
const GIMMICK_HP_EASE = 0.82;
const WORLD_GIMMICK = [null, 'foam', 'grass', 'timer', 'cream', 'mix'];
const GIMMICK_INFO = {
  foam:  { icon: '🫧', name: tr('あわ'),           desc: tr('あわの中のねこはつなげない。となりを消すと割れるよ') },
  grass: { icon: '🌱', name: tr('のびる草'),       desc: tr('草は毎ターンとなりに広がる！となりを消すとかれるよ') },
  timer: { icon: '💣', name: tr('じかんばくだん'), desc: tr('数字が0になると爆発してダメージ！となりを消すと解除') },
  cream: { icon: '🍦', name: tr('かたいクリーム'), desc: tr('となりを2回消すとこわれるよ') },
  mix:   { icon: '🌌', name: tr('ぜんぶ'),         desc: tr('あわ・草・ばくだん・クリームが全部出てくる！') },
};
const GIMMICK_TIP = {
  foam:  { spr: 'foam',  name: GIMMICK_INFO.foam.name,  desc: GIMMICK_INFO.foam.desc },
  sleep: { spr: null,    name: tr('ねむっているねこ'),  desc: tr('ねむっているねこはつなげない。となりを消すと起きるよ') },
  grass: { spr: 'grass', name: GIMMICK_INFO.grass.name, desc: GIMMICK_INFO.grass.desc },
  timer: { spr: 'timer', name: GIMMICK_INFO.timer.name, desc: GIMMICK_INFO.timer.desc },
  cream: { spr: 'cream', name: GIMMICK_INFO.cream.name, desc: GIMMICK_INFO.cream.desc },
  can:   { spr: 'can',   name: tr('缶詰'),            desc: tr('となりのねこを消すと開いて、お魚と必殺技ゲージがもらえるよ') },
  cuke:  { spr: null,    name: tr('きゅうり'),         desc: tr('敵が置いたじゃまもの。となりを消すとパリンと割れるよ') },
};
const TIMER_COUNT = 5;
const TIMER_DMG = 0.12;
const GRASS_MAX = 10;
const STAGES = STAGE_NAMES.map((name, idx) => {
  const world = Math.floor(idx / STAGES_PER_WORLD), no = (idx % STAGES_PER_WORLD) + 1;
  const rule = world === 0 && no < 6 ? null : STAGE_RULES[no - 1];
  return {
    idx, world, no, name,
    label: (world + 1) + '-' + no,
    colors: idx >= 20 ? 5 : 4,
    bossStage: no === 5 || no === 10,
    rule, turnLimit: rule === 'turns' ? TURN_LIMIT : 0,
    gimmick: WORLD_GIMMICK[world],
    gimmickN: WORLD_GIMMICK[world] ? Math.min(6, 1 + Math.floor(no / 2)) : 0,
  };
});
const ENEMIES = [
  { id: 'puppySleep', name: tr('ねむねむ子犬') },
  { id: 'puppy',      name: tr('わんぱく子犬') },
  { id: 'mouse',      name: tr('いたずらネズミ') },
  { id: 'roomba',     name: tr('おそうじルンバ') },
  { id: 'yarn',       name: tr('ころころ毛糸玉') },
];
const WORLD_ENEMIES = [
  { id: 'spray',   name: tr('シュッと霧吹き'),   sheet: 'enemies2' },
  { id: 'dryer',   name: tr('ブオーンドライヤー'), sheet: 'enemies2' },
  { id: 'crow',    name: tr('いたずらカラス'),   sheet: 'enemies2' },
  { id: 'ghost',   name: tr('ふわふわおばけ'),   sheet: 'enemies2' },
  { id: 'mikan',   name: tr('すっぱいみかん'),   sheet: 'enemies2' },
  { id: 'thunder', name: tr('ゴロゴロ雷雲'),     sheet: 'enemies2' },
];
const WORLD_LOCALS = [
  [{ id: 'slipper', name: tr('ぺたぺたスリッパ'), sheet: 'worldEnemiesA' }, { id: 'fan', name: tr('ぶんぶん扇風機'), sheet: 'worldEnemiesA' }, { id: 'lint', name: tr('コロコロ大王'), sheet: 'worldEnemiesA' }, { id: 'remote', name: tr('いじわるリモコン'), sheet: 'worldEnemiesA' }],
  [{ id: 'sponge', name: tr('あわあわスポンジ'), sheet: 'worldEnemiesA' }, { id: 'soap', name: tr('つるりん石けん'), sheet: 'worldEnemiesA' }, { id: 'shower', name: tr('ザバーッシャワー'), sheet: 'worldEnemiesA' }, { id: 'oke', name: tr('ぷかぷか湯おけ'), sheet: 'worldEnemiesA' }],
  [{ id: 'bee', name: tr('ぶんぶんハチ'), sheet: 'worldEnemiesB' }, { id: 'frog', name: tr('けろけろガエル'), sheet: 'worldEnemiesB' }, { id: 'jouro', name: tr('じゃばじゃばジョウロ'), sheet: 'worldEnemiesB' }, { id: 'mole', name: tr('ひょっこりモグラ'), sheet: 'worldEnemiesB' }],
  [{ id: 'bat', name: tr('ぱたぱたコウモリ'), sheet: 'worldEnemiesB' }, { id: 'candle', name: tr('ゆらゆらロウソク'), sheet: 'worldEnemiesB' }, { id: 'book', name: tr('まほうの本'), sheet: 'worldEnemiesB' }, { id: 'card', name: tr('トランプ兵'), sheet: 'worldEnemiesB' }],
  [{ id: 'whisk', name: tr('しゃかしゃか泡だて器'), sheet: 'worldEnemiesC' }, { id: 'pudding', name: tr('ぷるぷるプリン'), sheet: 'worldEnemiesC' }, { id: 'donut', name: tr('もちもちドーナツ'), sheet: 'worldEnemiesC' }, { id: 'candy', name: tr('ぺろぺろキャンディ'), sheet: 'worldEnemiesC' }],
  [{ id: 'alien', name: tr('ふしぎ宇宙人'), sheet: 'worldEnemiesC' }, { id: 'meteor', name: tr('ごろごろいん石'), sheet: 'worldEnemiesC' }, { id: 'rocket', name: tr('びゅーんロケット'), sheet: 'worldEnemiesC' }, { id: 'satellite', name: tr('ピコピコ衛星'), sheet: 'worldEnemiesC' }],
];
const WORLD_CLASSIC = ['roomba', 'yarn', 'puppy', 'puppySleep', 'mouse', 'yarn'];
const worldCast = (world) => WORLD_LOCALS[world % 6].concat([WORLD_ENEMIES[world % 6], ENEMIES.find((e) => e.id === WORLD_CLASSIC[world % 6])]);
const STAGE_LINEUP = [[0, 4, 1], [1, 5, 2], [2, 0, 3], [3, 4, 0], [5, 1, 4], [0, 2, 3], [1, 3, 5], [2, 5, 0], [3, 1, 4], [4, 2, 5]];
const stageEnemy = (stage, wave) => worldCast(stage.world)[STAGE_LINEUP[(stage.no - 1) % 10][wave - 1]];
const ALL_ENEMIES = ENEMIES.concat(WORLD_ENEMIES, ...WORLD_LOCALS);
const BOSSES = [
  { id: 'roomba', name: tr('巨大ルンバ王') },
  { id: 'duck',   name: tr('巨大アヒル隊長') },
  { id: 'shiba',  name: tr('巨大柴犬ボス') },
  { id: 'crown',  name: tr('巨大クラウンねこ') },
  { id: 'cake',   name: tr('巨大ケーキ王') },
  { id: 'star',   name: tr('巨大星ねこ') },
];
const TOWER_GUARDS = [
  { id: 'tsume',   name: tr('爪とぎ大魔王'), line: tr('ガリガリガリッ！この塔を登りたければ、わしをこえてゆけ！') },
  { id: 'clock',   name: tr('目覚まし将軍'), line: tr('ジリリリリ！おひるねの時間は、おしまいだーっ！') },
  { id: 'carry',   name: tr('キャリー大将'), line: tr('さあさあ、中にお入り。行き先は…動物病院だよ♪') },
  { id: 'collar',  name: tr('カラー騎士'),   line: tr('このえりがあるかぎり、だれも毛づくろいできぬ！') },
  { id: 'clipper', name: tr('ツメキリ蟹'),   line: tr('チョキチョキ…その爪、ぜんぶ切ってやるカニ！') },
  { id: 'moon',    name: tr('月の女王'),     line: tr('ふわぁ…ここまで来るなんて。てっぺんは、わたしの寝床よ。') },
  { id: 'scale',   sheet: 'towerBosses2', name: tr('体重計ゴーレム'),   line: tr('ピピッ…おやつの食べすぎだ！今日からダイエットだぞ！') },
  { id: 'pill',    sheet: 'towerBosses2', name: tr('おくすり博士'),     line: tr('にがーいお薬の時間です。ちゃんと飲むまで帰しませんよ。') },
  { id: 'foil',    sheet: 'towerBosses2', name: tr('アルミホイル男爵'), line: tr('シャカシャカ…この音、たまらないだろう？近づけるものなら近づいてみよ！') },
  { id: 'bell',    sheet: 'towerBosses2', name: tr('ピンポン魔王'),     line: tr('ピンポーン！ピンポーン！おひるねなんて、させるものか！') },
  { id: 'mirror',  sheet: 'towerBosses2', name: tr('鏡の魔女'),         line: tr('うふふ…鏡に映るのは、もう一匹のあなた。さあ、自分自身と戦いなさい！') },
  { id: 'star',    sheet: 'towerBosses2', name: tr('星の皇帝'),         line: tr('月の女王を倒したか。だが、この塔の本当のてっぺんは、星の上だ！') },
];
const STORY = {
  prologue: [
    { art: 'town',  text: tr('ここは、ねこたちの町「むぎゅタウン」。空のてっぺんの「おひさまのたま」のおかげで、町はいつもぽかぽか。ねこたちは毎日のんびり、おひるねをしていました。') },
    { art: 'steal', text: tr('ある夜、流れ星といっしょに「いたずら団」がやってきて、おひさまのたまを6つのかけらにわって、持っていってしまいました！') },
    { art: 'cold',  text: tr('町はひんやり、おひるねもできません。そこで、しらたまが言いました。「みんなで、むぎゅっと力を合わせよう！」') },
    { art: 'team',  text: tr('ねこは、くっつくほど強くなる。同じ色のなかまをつないで、かけらを取りもどしに出発だ！') },
  ],
  world: [
    tr('最初のかけらは、いつものリビングに。ルンバたちが、かけらをすいこんでしまったらしい…！'),
    tr('2つめのかけらは、お風呂場へ。シャワーに石けん、ドライヤー。ねこの苦手なものだらけ！'),
    tr('3つめのかけらは、庭のおく。かけらをくわえた柴犬が、うれしそうに走りまわっている！'),
    tr('4つめのかけらは、真夜中のお城。だれかがかけらを使って、ふしぎなショーを開いているみたい…'),
    tr('5つめのかけらは、お菓子のキッチン。かけらの光で、ケーキがどんどんふくらんでいる！'),
    tr('最後のかけらは、星空のむこう。いたずら団のボスが、ねこたちを待っている…！'),
  ],
  bossLine: {
    roomba: tr('ピピッ。ゴミ、ハッケン。スイコミ、カイシ！'),
    duck:   tr('ガーッ！この湯ぶねは、わしの池だ！'),
    shiba:  tr('わんっ！このキラキラ、ぼくのおもちゃだもん！'),
    crown:  tr('ようこそ、真夜中のショーへ！拍手のかわりに、かけらをどうぞ♪'),
    cake:   tr('もっと甘く、もっと大きく！かけらは、わたしのデコレーションよ！'),
    star:   tr('宇宙は、さむくてひとりぼっち…。このあたたかさは、返さないよ！'),
  },
  bossAfter: {
    roomba: tr('ピ…ピピ…。カケラ、オカエシ、シマス。'),
    duck:   tr('ガー…ちょっと、のぼせてただけだ…。'),
    shiba:  tr('くぅん…いっしょに遊びたかっただけなんだ。'),
    crown:  tr('ブラボー！きみたちのチームワークこそ、最高のショーだ！'),
    cake:   tr('ふくらみすぎて、食べきれないの…。みんなで分けて？'),
    star:   tr('…きみたちといっしょだと、あったかいね。'),
  },
  ending: [
    { art: 'sun',     text: tr('6つのかけらがそろって、おひさまのたまが空にもどりました。むぎゅタウンは、またぽかぽか！') },
    { art: 'friends', text: tr('ひとりぼっちだった星ねこも、ときどき遊びにくるようになりました。今日もみんなで、むぎゅっとおひるね。おしまい。') },
  ],
};
const GACHA_TABLE = [
  { id: 'white',  w: 6 },   { id: 'black', w: 6 },   { id: 'mike', w: 6 },
  { id: 'sakura', w: 6 },   { id: 'ohagi', w: 6 },   { id: 'potato', w: 6 },
  { id: 'chacha', w: 6 },   { id: 'gold',  w: 6 },   { id: 'milk', w: 6 },
  { id: 'saba',   w: 6 },   { id: 'fuwari', w: 6 },  { id: 'komugi', w: 6 },
  { id: 'ebi',    w: 4 },   { id: 'ninja', w: 4 },   { id: 'wizard', w: 4 },   { id: 'snow', w: 4 },
  { id: 'king',   w: 2 },   { id: 'ufo',   w: 2 },   { id: 'angel', w: 2 },    { id: 'dragon', w: 2 },
  { id: 'raijin', w: 2 },   { id: 'kaito', w: 2 },
];
const NORMAL_TABLE = [
  { id: 'white',  w: 11 },  { id: 'black', w: 11 },  { id: 'mike', w: 11 },
  { id: 'sakura', w: 11 },  { id: 'ohagi', w: 11 },  { id: 'potato', w: 11 },
  { id: 'chacha', w: 5 },   { id: 'gold',  w: 5 },   { id: 'milk', w: 5 },
  { id: 'saba',   w: 5 },   { id: 'fuwari', w: 5 },  { id: 'komugi', w: 5 },
  { id: 'ebi',    w: 1 },   { id: 'ninja', w: 1 },   { id: 'wizard', w: 1 },   { id: 'snow', w: 1 },
];
const DEX_TIERS = [
  { n: 8,  gems: 50 },
  { n: 12, gems: 100 },
  { n: 16, gems: 150 },
  { n: 20, gems: 300 },
  { n: 22, gems: 200 },
];
const CHALLENGE_GEMS = 10;
const CHALLENGES = {
  turns:   { icon: '⏱', text: (c) => tr`${c.n}ターン以内にクリア` },
  chain:   { icon: '🔗', text: () => tr('1回で8匹以上つなぐ') },
  hp:      { icon: '💖', text: () => tr('残りHP80%以上でクリア') },
  bombs:   { icon: '💥', text: () => tr('ボムを4回以上爆発させる') },
  color:   { icon: '🎨', text: (c) => tr`なぞって消すのは${PIECE_BY_ID[c.color].emoji}${PIECE_BY_ID[c.color].name}ねこだけ` },
  noskill: { icon: '🚫', text: () => tr('必殺技を使わずにクリア') },
};
const CHALLENGE_ORDER = ['turns', 'chain', 'hp', 'bombs', 'color', 'noskill'];
function challengeOf(idx) {
  const st = STAGES[idx];
  let kind = CHALLENGE_ORDER[(idx + Math.floor(idx / 6)) % 6];
  if (kind === 'hp' && st.rule === 'halfHp') kind = 'chain';
  const c = { kind, n: st.bossStage ? 9 : 7, color: PIECE_IDS[(idx * 3) % 4] };
  c.icon = CHALLENGES[kind].icon;
  c.text = CHALLENGES[kind].text(c);
  return c;
}
function challengeMet(c, stats, hpPct) {
  if (c.kind === 'turns') return stats.turns <= c.n;
  if (c.kind === 'chain') return stats.maxChain >= 8;
  if (c.kind === 'hp') return hpPct >= 0.8;
  if (c.kind === 'bombs') return stats.bombs >= 4;
  if (c.kind === 'noskill') return stats.skills === 0;
  if (c.kind === 'color') { const ids = Object.keys(stats.ids || {}); return ids.length > 0 && ids.every((id) => id === c.color); }
  return false;
}
const DAILY_QUESTS = [
  { id: 'kills',    text: tr('敵を5体撃破'),               target: 5, reward: { fish: 50 } },
  { id: 'chain5',   text: tr('5匹以上のチェインを3回達成'), target: 3, reward: { gems: 5 } },
  { id: 'bombs',    text: tr('ボムを3回爆発'),             target: 3, reward: { fish: 60, mata: 1 } },
  { id: 'stars',    text: tr('ステージ★を3つ獲得'),        target: 3, reward: { fish: 80, mata: 1 } },
  { id: 'levelups', text: tr('猫をレベルアップ1回'),       target: 1, reward: { fish: 40 } },
];
const LIFE_QUESTS = [
  { id: 'kills',    text: (n) => tr`敵を累計${n}体撃破`,           tiers: [10, 50, 150, 400, 1000],
    rewards: [{ fish: 60 }, { fish: 150 }, { gems: 15 }, { fish: 500 }, { gems: 40 }] },
  { id: 'chain5',   text: (n) => tr`5匹以上のチェインを累計${n}回`, tiers: [5, 20, 60, 150, 400],
    rewards: [{ fish: 60 }, { fish: 150 }, { gems: 15 }, { fish: 500 }, { gems: 40 }] },
  { id: 'bombs',    text: (n) => tr`ボムを累計${n}回爆発`,         tiers: [5, 20, 60, 150, 400],
    rewards: [{ fish: 60 }, { fish: 150 }, { gems: 15 }, { fish: 500 }, { gems: 40 }] },
  { id: 'stars',    text: (n) => tr`ステージ★を累計${n}個`,         tiers: [6, 18, 36, 72, 144, 240, 360],
    rewards: [{ fish: 80 }, { fish: 200 }, { gems: 20 }, { fish: 600 }, { gems: 60 }, { fish: 1500 }, { gems: 100 }] },
  { id: 'levelups', text: (n) => tr`猫のレベルアップを累計${n}回`,   tiers: [3, 10, 25, 50, 100],
    rewards: [{ fish: 50 }, { fish: 120 }, { gems: 15 }, { fish: 400 }, { gems: 40 }] },
  { id: 'chal',     text: (n) => tr`ステージのチャレンジを${n}個達成`, tiers: [3, 10, 25, 45, 60],
    rewards: [{ fish: 100 }, { gems: 20 }, { fish: 600 }, { gems: 50 }, { gems: 100 }] },
];
const DAILY_GEMS = 20;
const DAILY_MODS = [
  { id: 'fish',   name: tr('お魚3倍デー'),   desc: tr('1回目のクリアはお魚3倍！'),              fishMul: 3 },
  { id: 'easy',   name: tr('4色デー'),       desc: tr('ねこが4色だけ。つなげやすい！'),      colors: 4 },
  { id: 'strong', name: tr('強敵デー'),      desc: tr('敵のHPが1.4倍。ダイヤ+10！'),         hpMul: 1.4, gemBonus: 10 },
  { id: 'weak',   name: tr('弱点ラッシュ'),  desc: tr('弱点ダメージが1.5倍→2.5倍に！'),      weakMul: 2.5 },
];
const TOWER_BOSS_EVERY = 5;
const TOWER_IDX_PER_FLOOR = 1.6;
const TOWER_HP = 1.3;
const TOWER_BOSS_HP = 3.2;
const TOWER_GUARD_EVERY = 10;
const TOWER_GUARD_HP = 3.8;
const TOWER_HEAL = 0.3;
const TOWER_FISH_PER_FLOOR = 8;
const TOWER_GEMS_EVERY = 10;
const TOWER_GEMS = 10;
const SHOP_ITEMS = [
  { id: 'mugyu.adfree', kind: 'adfree', name: tr('広告カット＆スターター特典'), desc: tr('広告を見ずに報酬（無料コンティニュー・お魚2倍・無料ガチャ）＋💎300＋🐟1000（1回だけ）'), gems: 300, fish: 1000, price: '¥480', once: true },
  { id: 'mugyu.gems.s',   kind: 'gems', name: tr('ダイヤ60個パック'),   desc: tr('ちょっとだけ足りないときに'), gems: 60,   price: '¥160' },
  { id: 'mugyu.gems.m',   kind: 'gems', name: tr('ダイヤ200個パック'),  desc: tr('ガチャ2回ぶん'),               gems: 200,  bonus: 20,  price: '¥480' },
  { id: 'mugyu.gems.l',   kind: 'gems', name: tr('ダイヤ450個パック'),  desc: tr('ガチャ4回ぶん＋おまけ'),       gems: 450,  bonus: 82,  price: '¥980' },
  { id: 'mugyu.gems.xl',  kind: 'gems', name: tr('ダイヤ900個パック'),  desc: tr('10連ガチャ1回ぶん！'),         gems: 900,  bonus: 300, price: '¥1,600' },
  { id: 'mugyu.gems.xxl', kind: 'gems', name: tr('ダイヤ2000個パック'), desc: tr('10連ガチャ2回＋2回ぶん'),      gems: 2000, bonus: 800, price: '¥3,200' },
]
const RUSU_MAX_H = 8;
const RUSU_FISH_BASE = 30;
const RUSU_FISH_STEP = 3;
const RUSU_MATA_H = 3;
const AD_GACHA_PER_DAY = 3;
const EVENTS = [
  {
    id: 'xmas2026', name: tr('クリスマスイベント'), emoji: '🎄', start: '2026-12-01', end: '2026-12-25',
    desc: tr('イベントステージで🍬キャンディを集めて、ダイヤやレア猫と交換しよう！'),
    stageName: tr('ねこサンタのプレゼント大作戦'),
    bg: ['#eaf6ff', '#bfdcf3'], tile: ['#f6fbff', '#dcecf8'],
    img: 'battle_bg_xmas.jpg', snow: true, deco: 'xmas',
    cast: [
      { sheet: 'worldEnemiesB', id: 'candle' },
      { sheet: 'worldEnemiesC', id: 'candy' },
      { sheet: 'bosses', id: 'cake', boss: true },
    ],
    item: { name: tr('キャンディ'), emoji: '🍬' },
    candyBase: 30, candyStar3: 15,
    stages: [
      { id: 'easy',   name: tr('かんたん'),   lv: -6, min: 0,  candy: 20, hpMul: 0.7, ease: true },
      { id: 'normal', name: tr('ふつう'),     lv: 0,  min: 8,  candy: 30, ease: true },
      { id: 'hard',   name: tr('むずかしい'), lv: 3,  min: 20, candy: 50, first: 30, ease: true },
      { id: 'boss',   name: tr('聖夜の大ボス'), lv: 4, min: 30, candy: 80, first: 100, from: '2026-12-20', ease: true, bossHp: 1.5, bossName: tr('聖夜の巨大星ねこ'),
        cast: [{ sheet: 'worldEnemiesC', id: 'candy' }, { sheet: 'worldEnemiesB', id: 'candle' }, { sheet: 'bossXmas', id: 'star', boss: true }] },
    ],
    pickup: ['king', 'ufo'], pickupMul: 2,
    shop: [
      { id: 'santa', name: tr('★3 サンタしらたま（限定）'), cost: 300, cat: 'santa', limit: 1 },
      { id: 'santa2', name: tr('サンタしらたま 限界突破+1'), cost: 150, cat: 'santa', limit: 5, need: 'santa' },
      { id: 'gems',  name: tr('💎ダイヤ 50個'),     cost: 100, gems: 50,   limit: 6 },
      { id: 'fish',  name: tr('🐟お魚 1500匹'),     cost: 60,  fish: 1500, limit: 10 },
      { id: 'mata',  name: tr('🫒またたびの実 5個'), cost: 40,  mata: 5,    limit: 10 },
      { id: 'king',  name: tr('★4 ゴールデン王様にゃん'), cost: 600, cat: 'king', limit: 1 },
      { id: 'ufo',   name: tr('★4 UFOこたつにゃん'),   cost: 600, cat: 'ufo',  limit: 1 },
    ],
    advent: [
      { fish: 500 }, { candy: 20 }, { gems: 10 }, { mata: 2 }, { fish: 800 },
      { candy: 30 }, { gems: 20 }, { fish: 1000 }, { mata: 3 }, { candy: 40, big: true },
      { fish: 800 }, { gems: 20 }, { candy: 30 }, { mata: 3 }, { gems: 50, big: true },
      { fish: 1000 }, { candy: 40 }, { gems: 20 }, { mata: 4 }, { candy: 50, big: true },
      { fish: 1500 }, { gems: 30 }, { candy: 50 }, { mata: 5 }, { gems: 100, candy: 100, big: true },
    ],
  },
  {
    id: 'newyear2027', name: tr('お正月イベント'), emoji: '🎍', start: '2026-12-26', end: '2027-01-07',
    desc: tr('イベントステージで🍡おもちを集めて、ダイヤやレア猫と交換しよう！'),
    stageName: tr('ねこたちのもちつき大会'),
    bg: ['#fff3e6', '#ffd2b3'], tile: ['#fff8ef', '#ffe3cc'],
    img: 'battle_bg_newyear.jpg', deco: 'newyear',
    homeBg: 'home_bg_newyear.jpg',
    cast: [
      { sheet: 'nyEnemies', id: 'tako', name: tr('びゅんびゅん凧') },
      { sheet: 'nyEnemies', id: 'koma', name: tr('くるくるこま') },
      { sheet: 'bossNewyear', id: 'kagami', name: tr('大かがみもち'), boss: true },
    ],
    item: { name: tr('おもち'), emoji: '🍡' },
    candyBase: 30, candyStar3: 15,
    stages: [
      { id: 'easy',   name: tr('かんたん'),   lv: -6, min: 0,  candy: 20, hpMul: 0.7, ease: true },
      { id: 'normal', name: tr('ふつう'),     lv: 0,  min: 8,  candy: 30, ease: true },
      { id: 'hard',   name: tr('むずかしい'), lv: 3,  min: 20, candy: 50, first: 30, ease: true },
    ],
    pickup: ['raijin', 'kaito'], pickupMul: 2,
    shop: [
      { id: 'shishi', name: tr('★3 ししまい くろまめ（限定）'), cost: 300, cat: 'shishi', limit: 1 },
      { id: 'shishi2', name: tr('ししまい くろまめ 限界突破+1'), cost: 150, cat: 'shishi', limit: 5, need: 'shishi' },
      { id: 'gems',   name: tr('💎ダイヤ 50個'),     cost: 100, gems: 50,   limit: 5 },
      { id: 'fish',   name: tr('🐟お魚 1500匹'),     cost: 60,  fish: 1500, limit: 8 },
      { id: 'mata',   name: tr('🫒またたびの実 5個'), cost: 40,  mata: 5,    limit: 8 },
      { id: 'angel',  name: tr('★4 てんしにゃん'),   cost: 600, cat: 'angel',  limit: 1 },
      { id: 'dragon', name: tr('★4 ドラゴンにゃん'), cost: 600, cat: 'dragon', limit: 1 },
    ],
  },
];
const NEWS_URL = '';
const NEWS_LOCAL = [
  { id: 'v11', date: '2026-11-25', title: tr('バージョン1.1のお知らせ'),
    body: tr('クリスマスとお正月のイベントを追加しました。\n・毎日プレゼントがもらえる「アドベントカレンダー」\n・かんたん／ふつう／むずかしいのイベントステージ\n・限定ねこ「サンタしらたま」\n・ほかにも、運営からのお知らせが見られるようになりました') },
  { id: 'xmas2026', date: '2026-11-25', end: '2026-12-25', title: tr('🎄クリスマスイベント（12/1〜12/25）'),
    body: tr('イベントステージでキャンディを集めて、ダイヤや★4のねこ、限定ねこ「サンタしらたま」と交換しよう！\n12月20日からは「聖夜の大ボス」も登場します。') },
  { id: 'newyear2027', date: '2026-12-20', end: '2027-01-07', title: tr('🎍お正月イベント（12/26〜1/7）'),
    body: tr('お正月は「ねこたちのもちつき大会」！おもちを集めて、限定ねこ「ししまい くろまめ」や★4 てんしにゃん・ドラゴンにゃんと交換できます。') },
];
const WHATS_NEW = { ver: '1.1', items: [
  tr('🎁 毎日プレゼントがもらえる「アドベントカレンダー」'),
  tr('🎄 クリスマスのイベントステージ（かんたん・ふつう・むずかしい・聖夜の大ボス）'),
  tr('🎅 限定ねこ「サンタしらたま」'),
  tr('🎍 12月26日からはお正月イベント'),
  tr('📢 運営からのお知らせ'),
] };
const REVIEW_AFTER = 8;
