/* Target Time · idiomas (pt, en, es) e unidades (km, mi).
   O app é escrito em português; esta camada traduz o que aparece na tela.
   Dicionário em i18n-dict.js: { "texto em pt": ["en", "es"] }, com # no lugar de números. */
(function () {
  const D = window.TT_DICT || {}, RULES = (window.TT_RULES || []).map(r => [new RegExp(r[0]), r[1], r[2]]);
  const LANGS = ['pt', 'en', 'es'], nav = (navigator.language || 'pt').toLowerCase();
  let lang = null, unit = null, chosen = false;
  try { lang = localStorage.getItem('tt-lang'); unit = localStorage.getItem('tt-unit'); } catch (_) {}
  try { const q = new URLSearchParams(location.search).get('lang'); if (LANGS.includes(q)) { lang = q; try { localStorage.setItem('tt-lang', q); } catch (_) {} } } catch (_) {}
  chosen = LANGS.includes(lang);
  if (!chosen) lang = nav.startsWith('pt') ? 'pt' : nav.startsWith('es') ? 'es' : 'en';
  if (unit !== 'km' && unit !== 'mi') unit = /^en-(us|gb)$/.test(nav) || (nav === 'en') ? 'mi' : 'km';
  const LOC = { pt: 'pt-BR', en: 'en-US', es: 'es' }[lang];
  const NUM = /\d+(?:[.,:]\d+)*/g, miss = new Set();
  const ord = n => { n = +n; const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
  const num = x => lang !== 'en' ? x : /^\d+,\d+$/.test(x) ? x.replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(x) ? x.replace(/\./g, ',') : x;
  const post = s => lang === 'en' ? s.replace(/(\d+)\.?º/g, (_, n) => ord(n)) : s;

  /* distância e ritmo */
  const KM = 1.609344;
  const dist = (km, dec) => { const v = unit === 'mi' ? km / KM : km; const d = dec == null ? (v >= 100 ? 0 : v >= 10 ? 1 : 2) : dec; let s = v.toFixed(d); if (lang !== 'en') s = s.replace('.', ','); return s; };
  const pace = secPerKm => { const p = Math.round(unit === 'mi' ? secPerKm * KM : secPerKm); return Math.floor(p / 60) + ':' + String(p % 60).padStart(2, '0'); };
  const uconv = s => unit !== 'mi' || !/km\b/.test(s) ? s : s
    .replace(/(\d+):(\d\d) ?\/km\b/g, (a, m, x) => pace(+m * 60 + +x) + '/mi')
    .replace(/(\d+(?:[.,]\d+)?)( ?)km\b/g, (a, n, sp) => { const v = parseFloat(n.replace(',', '.')) / KM, f = n.split(/[.,]/)[1]; let o = v === 0 ? '0' : v.toFixed(f ? f.length : v >= 100 ? 0 : 1); return (lang === 'en' ? o : o.replace('.', ',')) + sp + 'mi'; })
    .replace(/^\/km$/, '/mi');

  function core(c) {
    const i = lang === 'en' ? 0 : 1;
    let e = D[c];
    if (e) return post(e[i]);
    const nums = [], key = c.replace(NUM, x => { nums.push(x); return '#'; });
    e = nums.length && D[key];
    if (e) { let k = 0; return post(e[i].replace(/\{(\d)\}|#/g, (a, n) => num(n !== undefined ? nums[+n] : nums[k++]) ?? '')); }
    for (const [re, en, es] of RULES) { const m = c.match(re); if (m) return post((i ? es : en).replace(/\$(\d)/g, (a, n) => m[+n] == null ? '' : tr(m[+n]))); }
    if (unit === 'mi' && /\/mi\b/.test(c)) { const o = core(c.replace(/\/mi\b/g, '/km')); if (o != null) return o.replace(/\/km\b/g, '/mi'); }
    if (lang === 'en' && /\d/.test(c)) { const o = post(c.replace(NUM, num)); if (o !== c) return o; }
    return null;
  }
  function tr(s) {
    if (s == null || s === '') return s;
    s = String(s);
    if (lang === 'pt') return uconv(s);
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), c = m[2].replace(/\s+/g, ' ');
    if (!c) return s;
    if (!/[A-Za-zÀ-ú]/.test(c)) return lang === 'en' && /\d[,.]\d|º/.test(c) ? m[1] + post(c.replace(NUM, num)) + m[3] : s;
    const o = core(c);
    if (o == null) { if (/[a-zà-ú]{3}/.test(c)) miss.add(c); return uconv(s); }
    return m[1] + uconv(o) + m[3];
  }

  /* aplica no que aparece na tela */
  const SKIP = 'script,style,textarea,[translate="no"],.notr,.bub,.pcap,.ugc';
  const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'], asrc = new WeakMap();
  function text(n) {
    const p = n.parentElement; if (!p || p.closest(SKIP)) return;
    const cur = n.nodeValue, st = n.__tt;
    if (st && st.out === cur) return;
    if (p.tagName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', cur.trim());
    const out = tr(cur); n.__tt = { out };
    if (out !== cur) n.nodeValue = out;
  }
  function attrs(el) {
    if (el.closest && el.closest('[translate="no"],.notr')) return;
    for (const a of ATTRS) { const v = el.getAttribute(a); if (!v) continue; let st = asrc.get(el); if (st && st[a] === v) continue; const o = tr(v); if (!st) asrc.set(el, st = {}); st[a] = o; if (o !== v) el.setAttribute(a, o); }
  }
  function walk(root) {
    if (root.nodeType === 3) return text(root);
    if (root.nodeType !== 1) return;
    if (root.matches && root.matches(SKIP)) { return; }
    attrs(root); root.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(attrs);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; const list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(text);
  }
  function start() {
    document.documentElement.lang = LOC;
    document.querySelectorAll('#lngsw [data-lng]').forEach(b => b.classList.toggle('on', b.dataset.lng === lang));
    if (lang === 'pt' && unit !== 'mi') return;
    walk(document.body);
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') text(m.target); else if (m.type === 'attributes') attrs(m.target); else m.addedNodes.forEach(walk); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

  /* imagens geradas (Stories, relatório) e compartilhamento também saem traduzidos */
  if (lang !== 'pt' || unit === 'mi') {
    try { const P = CanvasRenderingContext2D.prototype; for (const f of ['fillText', 'strokeText', 'measureText']) { const o = P[f]; P[f] = function (t, ...a) { return o.call(this, tr(t), ...a); }; } } catch (_) {}
    try { if (navigator.share) { const o = navigator.share.bind(navigator); navigator.share = d => o(d && typeof d === 'object' ? Object.assign({}, d, d.title ? { title: tr(d.title) } : {}, d.text ? { text: tr(d.text) } : {}) : d); } } catch (_) {}
  }

  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-lng],[data-unit]'); if (!b) return; if (b.dataset.lng) window.TT.setLang(b.dataset.lng); else window.TT.setUnit(b.dataset.unit); });
  window.TT = {
    lang, unit, LOC, chosen, T: tr, miss, dist, pace, du: unit, perU: '/' + unit,
    setLang(l) { if (!LANGS.includes(l)) return; try { localStorage.setItem('tt-lang', l); } catch (_) {} if (l !== lang || !chosen) location.reload(); },
    setUnit(u) { if (u !== 'km' && u !== 'mi') return; try { localStorage.setItem('tt-unit', u); } catch (_) {} if (u !== unit) location.reload(); },
    foreign: lang !== 'pt'
  };
})();
