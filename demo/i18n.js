'use strict';
const LANG_KEY = 'mugyu-lang';
const LANGS = [['ja', '日本語'], ['en', 'English'], ['zh', '繁體中文'], ['ko', '한국어']];
const LANG = (() => {
  try { const v = localStorage.getItem(LANG_KEY); if (LANGS.some((l) => l[0] === v)) return v; } catch (e) { /* noop */ }
  const nav = ((navigator.languages && navigator.languages[0]) || navigator.language || 'ja').toLowerCase();
  if (nav.startsWith('ja')) return 'ja';
  if (nav.startsWith('zh')) return 'zh';
  if (nav.startsWith('ko')) return 'ko';
  return 'en';
})();
document.documentElement.lang = LANG === 'zh' ? 'zh-Hant' : LANG;
if (LANG === 'zh') document.documentElement.style.setProperty('--font', "'PingFang TC','Heiti TC','Hiragino Maru Gothic ProN',sans-serif");
if (LANG === 'ko') document.documentElement.style.setProperty('--font', "'Apple SD Gothic Neo','Hiragino Maru Gothic ProN',sans-serif");
function setLang(lang) {
  try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* noop */ }
  location.reload();
}
function langDicts() {
  const en = typeof I18N_EN !== 'undefined' ? I18N_EN : null;
  if (LANG === 'en') return [en];
  if (LANG === 'zh') return [typeof I18N_ZH !== 'undefined' ? I18N_ZH : null, en];
  if (LANG === 'ko') return [typeof I18N_KO !== 'undefined' ? I18N_KO : null, en];
  return [];
}
let I18N_DICTS_CACHE = null;
function dicts() { if (!I18N_DICTS_CACHE) I18N_DICTS_CACHE = langDicts().filter(Boolean); return I18N_DICTS_CACHE; }
function lookup(key) {
  for (const d of dicts()) { const v = d[key]; if (v !== undefined) return v; }
  return undefined;
}
function tr(s, ...vals) {
  if (Array.isArray(s) && s.raw) {
    const plain = () => s.reduce((a, part, i) => a + part + (i < vals.length ? vals[i] : ''), '');
    if (!dicts().length) return plain();
    const key = s.raw.reduce((a, part, i) => a + part + (i < vals.length ? '{' + i + '}' : ''), '');
    const t = lookup(key);
    return t === undefined ? plain() : t.replace(/\{(\d+)\}/g, (m, i) => vals[i]);
  }
  if (!dicts().length) return s;
  const t = lookup(s);
  return t === undefined ? s : t;
}
function translateStatic(root) {
  if (!dicts().length) return;
  const JA = /[぀-ヿ㐀-鿿]/;
  const walk = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  nodes.forEach((n) => {
    const t = n.nodeValue, k = t.trim();
    if (!k || !JA.test(k)) return;
    const v = lookup(k);
    if (v !== undefined) n.nodeValue = t.replace(k, v);
  });
  (root || document).querySelectorAll('[alt],[title],[aria-label]').forEach((el) => {
    ['alt', 'title', 'aria-label'].forEach((a) => { const v = el.getAttribute(a); const t = v && lookup(v.trim()); if (t !== undefined && t !== null) el.setAttribute(a, t); });
  });
  const tt = lookup(document.title);
  if (tt !== undefined) document.title = tt;
}
