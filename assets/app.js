/*
 * 画面本体 / Main application
 *
 * - 外部との通信は一切しません（fetch・XHR・WebSocket・外部スクリプトなし）。
 * - 申告ソフトにはアクセスしません。金額を並べ、利用者がコピーして自分で貼り付けます。
 * - 入力は localStorage（cstg:v1: で始まるキー）だけに保存します。
 * - 画面は createElement と textContent だけで組み立てます（innerHTML を使わない）。
 */
(function (root) {
  'use strict';

  var TG = root.TG || {};
  var doc = root.document;
  if (!doc) return;

  var PREFIX = 'cstg:v1:';
  var WIPE_PREFIX = 'cstg:';
  var FORMAT = 'ca-sole-prop-tax-guide';
  var FORMAT_VERSION = 1;
  var MAX_FILE_BYTES = 1024 * 1024;
  var MAX_TEXT = 200;
  var MIN_PASSWORD = 8;
  var REPO_URL = 'https://github.com/moriyama-dev/ca-sole-prop-tax-guide';

  var forms = TG.forms;
  var rates = TG.rates;
  var sources = TG.sources;
  var i18n = TG.i18n;
  var profile = TG.profiles && TG.profiles[TG.activeProfile];

  if (!forms || !rates || !sources || !i18n || !profile) {
    var broken = doc.getElementById('app');
    if (broken) broken.textContent = 'Data files failed to load. / データファイルを読み込めませんでした。';
    return;
  }

  var items = forms.items;

  /* ================================================================== *
   * 保存領域
   * ================================================================== */
  var store = (function () {
    var ls = null;
    try {
      ls = root.localStorage;
      ls.setItem(PREFIX + 'probe', '1');
      ls.removeItem(PREFIX + 'probe');
    } catch (e) { ls = null; }
    return {
      ok: !!ls,
      get: function (key) {
        if (!ls) return null;
        try { var s = ls.getItem(PREFIX + key); return s ? JSON.parse(s) : null; } catch (e) { return null; }
      },
      set: function (key, value) {
        if (!ls) return false;
        try { ls.setItem(PREFIX + key, JSON.stringify(value)); return true; } catch (e) { return false; }
      },
      remove: function (key) {
        if (!ls) return;
        try { ls.removeItem(PREFIX + key); } catch (e) { /* ignore */ }
      },
      clearAll: function () {
        if (!ls) return;
        try {
          var keys = [];
          for (var i = 0; i < ls.length; i += 1) {
            var k = ls.key(i);
            if (k && k.indexOf(WIPE_PREFIX) === 0) keys.push(k);
          }
          keys.forEach(function (k) { ls.removeItem(k); });
        } catch (e) { /* ignore */ }
      }
    };
  })();

  /* ================================================================== *
   * 状態
   * ================================================================== */
  function emptyData() {
    return { values: {}, settings: { incomeType: 'business', gstMode: 'none' } };
  }

  /* 外から来たデータ（保存領域・読み込んだファイル）を、知っている項目だけに絞る */
  function sanitizeData(raw) {
    var out = emptyData();
    if (!raw || typeof raw !== 'object') return out;
    var s = raw.settings;
    if (s && typeof s === 'object') {
      if (s.incomeType === 'business' || s.incomeType === 'professional') out.settings.incomeType = s.incomeType;
      if (s.gstMode === 'none' || s.gstMode === 'regular' || s.gstMode === 'quick') out.settings.gstMode = s.gstMode;
    }
    var v = raw.values;
    if (v && typeof v === 'object') {
      Object.keys(v).forEach(function (key) {
        var base = key.split(':')[0];
        var suffix = key.slice(base.length);
        var it = Object.prototype.hasOwnProperty.call(items, base) ? items[base] : null;
        if (!it || it.kind !== 'input') return;
        if (suffix !== '' && suffix !== ':memo' && suffix !== ':pct') return;
        if (suffix === ':memo' && !it.memo) return;
        if (suffix === ':pct' && !it.helper) return;
        if (typeof v[key] !== 'string') return;
        var text = v[key].slice(0, MAX_TEXT);
        if (text !== '') out.values[key] = text;
      });
    }
    return out;
  }

  function hasEntries(data) { return Object.keys(data.values).length > 0; }

  /* 貼り付けの「済み」の印と、照合で入れた金額（この端末の中だけ。書き出しファイルには入れない） */
  function emptyTransfer() { return { done: {}, rec: {} }; }

  function sanitizeTransfer(raw) {
    var out = emptyTransfer();
    if (!raw || typeof raw !== 'object') return out;
    var d = raw.done;
    if (d && typeof d === 'object') {
      Object.keys(d).forEach(function (id) {
        var it = Object.prototype.hasOwnProperty.call(items, id) ? items[id] : null;
        if (it && it.kind === 'input' && typeof d[id] === 'string' && /^-?\d{1,9}\.\d\d$/.test(d[id])) out.done[id] = d[id];
      });
    }
    var r = raw.rec;
    if (r && typeof r === 'object') {
      (profile.reconcile || []).forEach(function (chk) {
        if (typeof r[chk.id] === 'string' && r[chk.id] !== '') out.rec[chk.id] = r[chk.id].slice(0, 20);
      });
    }
    return out;
  }

  var state = {
    lang: 'ja',
    year: rates.defaultYear,
    mode: 'entry',
    data: emptyData(),
    prev: null,
    transfer: emptyTransfer()
  };

  function supportedYear(y) { return rates.supportedYears.indexOf(y) !== -1; }

  function loadYear(year) {
    state.year = year;
    state.data = sanitizeData(store.get('year:' + year));
    var p = store.get('prev:' + year);
    state.prev = (p && typeof p.taxYear === 'number' && p.taxYear < year)
      ? { taxYear: p.taxYear, data: sanitizeData(p.data) } : null;
    state.transfer = sanitizeTransfer(store.get('transfer:' + year));
  }

  function saveData() { store.set('year:' + state.year, state.data); }
  function saveUi() { store.set('ui', { lang: state.lang, year: state.year, mode: state.mode }); }
  function saveTransfer() { store.set('transfer:' + state.year, state.transfer); }

  function init() {
    var uiPref = store.get('ui') || {};
    var nav = (root.navigator && root.navigator.language) || '';
    state.lang = (uiPref.lang === 'ja' || uiPref.lang === 'en') ? uiPref.lang : (/^ja\b/i.test(nav) ? 'ja' : 'en');
    state.mode = uiPref.mode === 'transfer' ? 'transfer' : 'entry';
    loadYear(supportedYear(uiPref.year) ? uiPref.year : rates.defaultYear);
    render();
  }

  /* ================================================================== *
   * 文言
   * ================================================================== */
  function t(key, vars) {
    var dict = i18n[state.lang] || i18n.en;
    var s = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : (i18n.en[key] || key);
    if (vars) {
      s = s.replace(/\{([a-zA-Z]+)\}/g, function (m, name) {
        return Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : m;
      });
    }
    return s;
  }

  function pick(obj) {
    if (obj == null) return '';
    if (typeof obj === 'string') return obj;
    return obj[state.lang] || obj.en || '';
  }

  /* ================================================================== *
   * 金額
   * ================================================================== */
  function normalizeNumberText(text) {
    var s = String(text == null ? '' : text);
    if (s.normalize) s = s.normalize('NFKC');
    return s
      .replace(/[−‐‑‒–ー]/g, '-')
      .replace(/。/g, '.')
      .replace(/[\s,$、¥]/g, '');
  }

  /* 文字列 → セント（整数）。小数は 2 桁まで。読めないものは ok:false（勝手に丸めない） */
  function parseMoney(text, allowNegative) {
    var s = normalizeNumberText(text);
    if (s === '') return { ok: true, empty: true, cents: 0 };
    var m = /^(-?)(\d{0,9})(?:\.(\d{0,2}))?$/.exec(s);
    if (!m || (m[2] === '' && !m[3])) return { ok: false, empty: false, cents: 0, reason: 'invalidAmount' };
    if (m[1] && !allowNegative) return { ok: false, empty: false, cents: 0, reason: 'invalidNegative' };
    var cents = parseInt(m[2] || '0', 10) * 100 + parseInt(((m[3] || '') + '00').slice(0, 2), 10);
    if (m[1]) cents = -cents;
    return { ok: true, empty: false, cents: cents || 0 };
  }

  /* 0〜100 の割合 → 1 万分率（整数） */
  function parsePercent(text) {
    var s = normalizeNumberText(text).replace(/%/g, '');
    if (s === '') return { ok: true, empty: true, bp: 0 };
    var m = /^(\d{1,3})(?:\.(\d{0,2}))?$/.exec(s);
    if (!m) return { ok: false, empty: false, bp: 0 };
    var bp = parseInt(m[1], 10) * 100 + parseInt(((m[2] || '') + '00').slice(0, 2), 10);
    if (bp > 10000) return { ok: false, empty: false, bp: 0 };
    return { ok: true, empty: false, bp: bp };
  }

  function formatMoney(cents, plain) {
    var neg = cents < 0;
    var a = Math.abs(cents);
    var dollars = String(Math.floor(a / 100));
    var c = a % 100;
    if (!plain) dollars = dollars.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + dollars + '.' + (c < 10 ? '0' : '') + c;
  }

  /* cents × num ÷ den を、整数のまま四捨五入する */
  function mulDiv(cents, num, den) {
    var neg = cents < 0;
    var n = Math.abs(cents) * num;
    var q = Math.floor(n / den);
    var r = n - q * den;
    if (r * 2 >= den) q += 1;
    return neg ? -q : q;
  }

  /* ================================================================== *
   * data/rates.js の値
   * ================================================================== */
  function rateEntry(year, path) {
    var y = rates.years[year];
    if (!y) return null;
    var parts = path.split('.');
    var node = y;
    for (var i = 0; i < parts.length; i += 1) {
      if (!node || typeof node !== 'object' || !Object.prototype.hasOwnProperty.call(node, parts[i])) return null;
      node = node[parts[i]];
    }
    return (node && typeof node === 'object' && typeof node.value === 'number') ? node : null;
  }

  function formatRateDollars(value) {
    var cents = Math.round(value * 100);
    var s = formatMoney(cents, false);
    return '$' + (cents % 100 === 0 ? s.slice(0, -3) : s);
  }

  /* 文中の {$cpp.ympe} {%cpp.selfBaseRatePct} を値に置き換える */
  function fill(text, year) {
    return String(text).replace(/\{([$%])([a-zA-Z0-9.]+)\}/g, function (m, kind, path) {
      var e = rateEntry(year, path);
      if (!e) return '(' + t('unconfirmed') + ')';
      return kind === '$' ? formatRateDollars(e.value) : (String(e.value) + '%');
    });
  }

  function ratePathsInText(text, out) {
    String(text || '').replace(/\{[$%]([a-zA-Z0-9.]+)\}/g, function (m, path) { out[path] = true; return m; });
  }

  function ratePathsInExpr(e, out) {
    if (!Array.isArray(e)) return;
    if (e[0] === 'k') out[e[1]] = true;
    if (e[0] === 'rate') out[e[2]] = true;
    for (var i = 1; i < e.length; i += 1) ratePathsInExpr(e[i], out);
  }

  /* その項目が使っている値のうち、選んだ年度の値がまだ無いもの（古い年度の値） */
  function staleYearsOf(it, year) {
    var paths = {};
    ratePathsInExpr(it.expr, paths);
    ratePathsInText(pick(it.desc), paths);
    ratePathsInText(pick(it.detail), paths);
    var years = {};
    Object.keys(paths).forEach(function (p) {
      var e = rateEntry(year, p);
      if (e && e.valueYear && e.valueYear !== year) years[e.valueYear] = true;
    });
    return Object.keys(years).map(Number).sort();
  }

  /* ================================================================== *
   * 計算
   * ================================================================== */
  function isVisible(it, settings) {
    var s = it.show;
    if (!s) return true;
    if (s.type && settings.incomeType !== s.type) return false;
    if (s.gst && settings.gstMode !== s.gst) return false;
    return true;
  }

  /* data（values と settings）から、全項目の金額（セント）を出す。確認できない値を使う項目は null */
  function evaluate(data, year) {
    var cache = {};
    var busy = {};
    var settings = data.settings;

    function value(id) {
      if (Object.prototype.hasOwnProperty.call(cache, id)) return cache[id];
      var it = Object.prototype.hasOwnProperty.call(items, id) ? items[id] : null;
      var v = 0;
      if (it && isVisible(it, settings) && !busy[id]) {
        busy[id] = true;
        if (it.kind === 'input') {
          var p = parseMoney(data.values[id], !!it.allowNegative);
          v = p.ok ? p.cents : 0;
        } else {
          v = ev(it.expr);
        }
        busy[id] = false;
      }
      cache[id] = v;
      return v;
    }

    function ev(e) {
      if (typeof e === 'number') return e;
      if (typeof e === 'string') return value(e);
      if (!Array.isArray(e)) return 0;
      var op = e[0];
      var a, b, i, r, entry;
      switch (op) {
        case 'add':
          r = 0;
          for (i = 1; i < e.length; i += 1) { a = ev(e[i]); if (a === null) return null; r += a; }
          return r;
        case 'sub':
          a = ev(e[1]); b = ev(e[2]);
          return (a === null || b === null) ? null : a - b;
        case 'min':
          a = ev(e[1]); b = ev(e[2]);
          return (a === null || b === null) ? null : Math.min(a, b);
        case 'pos':
          a = ev(e[1]);
          return a === null ? null : Math.max(0, a);
        case 'k':
          entry = rateEntry(year, e[1]);
          return entry ? Math.round(entry.value * 100) : null;
        case 'rate':
          a = ev(e[1]);
          entry = rateEntry(year, e[2]);
          return (a === null || !entry) ? null : mulDiv(a, Math.round(entry.value * 1000), 100000);
        case 'ifType':
          return settings.incomeType === e[1] ? ev(e[2]) : ev(e[3]);
        case 'ifGst':
          return settings.gstMode === e[1] ? ev(e[2]) : ev(e[3]);
        default:
          return 0;
      }
    }

    return { value: value };
  }

  /* ================================================================== *
   * DOM の小道具
   * ================================================================== */
  function h(tag, attrs) {
    var el = doc.createElement(tag);
    var k, v, i;
    if (attrs) {
      for (k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
        v = attrs[k];
        if (v === null || v === undefined || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k.indexOf('on') === 0) el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? '' : String(v));
      }
    }
    for (i = 2; i < arguments.length; i += 1) append(el, arguments[i]);
    return el;
  }

  function append(el, child) {
    if (child === null || child === undefined || child === false) return;
    if (Array.isArray(child)) { child.forEach(function (c) { append(el, c); }); return; }
    el.appendChild(typeof child === 'string' ? doc.createTextNode(child) : child);
  }

  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }

  function paragraphs(text, cls) {
    return String(text).split('\n').filter(function (s) { return s !== ''; }).map(function (s) {
      return h('p', { class: cls || null, text: s });
    });
  }

  function extLink(url, text) {
    return h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', text: text });
  }

  /* ================================================================== *
   * 問題を報告／要望を伝える
   *   GitHub の新しい Issue の画面を、別のタブで開く（このページからの通信ではなく、利用者が押すリンク）。
   *   本文に入れておくのは、ツールとブラウザの情報だけ。入力した金額・メモ・ページの場所は入れない。
   * ================================================================== */
  function torontoNow() {
    try {
      return new Date().toLocaleString('sv-SE', { timeZone: 'America/Toronto' }).slice(0, 16) + ' (America/Toronto)';
    } catch (e) {
      return new Date().toISOString().slice(0, 16) + ' (UTC)';
    }
  }

  function issueUrl(kind) {
    var isRequest = kind === 'request';
    var ua = (root.navigator && root.navigator.userAgent) || 'unknown';
    var local = root.location && root.location.protocol === 'file:';
    var body = [
      '<!-- Please do not write your amounts or personal information here. / 金額や個人情報は書かないでください。 -->',
      ''
    ].concat(isRequest
      ? ['**What would you like this guide to do? / してほしいこと**', '', '', '**Why would it help? / それがあると何が楽になるか**', '', '']
      : ['**What happened / 何が起きたか**', '', '', '**Steps to reproduce / 再現手順**', '', '']
    ).concat([
      '---',
      '- Guide: data checked ' + rates.lastChecked + ', Form T2125 ' + rates.formEdition.t2125 + ' edition',
      '- Opened as: ' + (local ? 'local file' : 'web page'),
      '- Tax year: ' + state.year + ', view: ' + (state.mode === 'transfer' ? 'paste and check' : 'enter amounts'),
      '- Browser: ' + ua,
      '- Language: ' + state.lang,
      '- Time: ' + torontoNow()
    ]).join('\n');
    return REPO_URL + '/issues/new?labels=' + (isRequest ? 'enhancement' : 'bug') + '&body=' + encodeURIComponent(body);
  }

  function issueLink(kind, id, text) {
    var a = extLink(issueUrl(kind), text);
    /* 押した時点の日時・年度・表示にする */
    var refresh = function () { a.setAttribute('href', issueUrl(kind)); };
    a.id = id;
    a.addEventListener('click', refresh);
    a.addEventListener('auxclick', refresh);
    return a;
  }

  /* ================================================================== *
   * 画面
   * ================================================================== */
  var ui = null;
  var statusTimer = null;

  function setStatus(message, isError) {
    if (!ui || !ui.status) return;
    ui.status.textContent = message;
    ui.status.className = 'status' + (isError ? ' status-error' : '') + (message ? ' status-on' : '');
    if (statusTimer) root.clearTimeout(statusTimer);
    if (message && !isError) {
      statusTimer = root.setTimeout(function () {
        if (ui && ui.status) { ui.status.textContent = ''; ui.status.className = 'status'; }
      }, 6000);
    }
  }

  function lineOf(it) {
    var l = it.line;
    if (l && typeof l === 'object') l = l[state.data.settings.incomeType] || l.business;
    return l || '';
  }

  function lineText(it) {
    var l = lineOf(it);
    if (it.lineLabel) return pick(it.lineLabel);
    if (it.linePrefix === 'T1') return t('t1Line', { line: l });
    if (it.linePrefix === 'S8') return t('s8Line', { line: l });
    return l + (it.amount ? ' (' + it.amount + ')' : '');
  }

  function officialOf(it) {
    var o = it.official;
    if (o && typeof o === 'object') o = o[state.data.settings.incomeType] || o.business;
    return o || '';
  }

  function refList(refs) {
    var ul = h('ul', { class: 'refs' });
    (refs || []).forEach(function (ref) {
      var src = sources.list[ref.src];
      if (!src) return;
      var meta = t('refChecked', { date: src.checked });
      if (src.taxYear) meta += ' · ' + t('refYear', { year: src.taxYear });
      ul.appendChild(h('li', null,
        extLink(src.url + (ref.anchor ? '#' + ref.anchor : ''), pick(src.title)),
        h('span', { class: 'ref-meta', text: '（' + meta + '）' })
      ));
    });
    return ul;
  }

  function copyText(text) {
    function fallback() {
      return new root.Promise(function (resolve, reject) {
        var ta = h('textarea', { class: 'clip-helper', readonly: true, 'aria-hidden': 'true', tabindex: '-1' });
        ta.value = text;
        doc.body.appendChild(ta);
        var okay = false;
        try { ta.select(); ta.setSelectionRange(0, text.length); okay = doc.execCommand('copy'); } catch (e) { okay = false; }
        doc.body.removeChild(ta);
        if (okay) resolve(); else reject(new Error('copy-failed'));
      });
    }
    var nav = root.navigator;
    if (nav && nav.clipboard && typeof nav.clipboard.writeText === 'function') {
      return nav.clipboard.writeText(text).then(null, fallback);
    }
    return fallback();
  }

  function flashCopied(btn, label) {
    btn.textContent = t('copied');
    btn.classList.add('copied');
    root.setTimeout(function () { btn.textContent = label; btn.classList.remove('copied'); }, 1500);
  }

  function copyButton(getValue, label, statusKey, lineLabel) {
    var btn = h('button', { type: 'button', class: 'btn copy', text: label });
    btn.addEventListener('click', function () {
      var v = getValue();
      if (v === null) { setStatus(t('copyInvalid'), true); return; }
      copyText(v).then(function () {
        flashCopied(btn, label);
        setStatus(t(statusKey, { line: lineLabel, value: v }), false);
      }, function () { setStatus(t('copyFailed'), true); });
    });
    return btn;
  }

  /* ---- 対応表（profiles/）にある、申告ソフト固有の案内 ---- */
  function sourceLink(srcId) {
    var src = sources.list[srcId];
    if (!src) return null;
    return h('span', { class: 'ref-meta' }, '（', t('wsSource') + ': ', extLink(src.url, pick(src.title)), '、', t('refChecked', { date: src.checked }), '）');
  }

  function profileFieldNodes(id) {
    var f = profile.fields && Object.prototype.hasOwnProperty.call(profile.fields, id) ? profile.fields[id] : null;
    if (!f) return null;
    var box = h('div', { class: 'ws-hint' });
    if (f.label) {
      box.appendChild(h('p', null,
        h('span', { class: 'ws-hint-label', text: t('wsLabel', { name: pick(profile.name) }) + ': ' }),
        h('span', { lang: 'en', text: '“' + f.label + '”' })));
    }
    box.appendChild(h('p', null,
      h('span', { class: 'ws-hint-label', text: t('wsNote', { name: pick(profile.name) }) + ': ' }),
      pick(f.note), ' ', sourceLink(f.src)));
    return box;
  }

  /* ---- 1 項目 ---- */
  function renderItem(id) {
    var it = items[id];
    var settings = state.data.settings;
    if (!it || !isVisible(it, settings)) return null;

    var year = state.year;
    var lt = lineText(it);
    var name = pick(it.name);
    var official = officialOf(it);
    var isInput = it.kind === 'input';

    var art = h('article', {
      class: 'item' + (isInput ? ' item-input' : ' item-calc') + (it.key ? ' item-key' : ''),
      id: 'item-' + id, tabindex: '-1', 'data-item': id
    });

    art.appendChild(h('header', { class: 'item-head' },
      h('span', { class: 'line', text: lt }),
      h('h3', { text: name }),
      h('span', { class: 'tag ' + (isInput ? 'tag-input' : 'tag-calc'), text: isInput ? t('youEnter') : t('autoCalc') })
    ));

    if (official && (state.lang !== 'en' || official !== name)) {
      art.appendChild(h('p', { class: 'official' },
        h('span', { class: 'official-label', text: t('formWording') + ': ' }),
        h('span', { lang: 'en', text: official })
      ));
    }

    append(art, paragraphs(fill(pick(it.desc), year), 'desc'));
    append(art, profileFieldNodes(id));
    if (it.t1) art.appendChild(h('p', { class: 'desc goes', text: t('goesToT1', { line: it.t1 }) }));

    staleYearsOf(it, year).forEach(function (vy) {
      art.appendChild(h('p', { class: 'stale', text: t('staleValue', { valueYear: vy, year: year }) }));
    });

    /* 入力欄または計算結果 */
    var entry = h('div', { class: 'entry' });
    if (isInput) {
      var input = h('input', {
        type: 'text', id: 'in-' + id, class: 'amount', inputmode: 'decimal', autocomplete: 'off',
        spellcheck: 'false', placeholder: '0.00', 'aria-label': t('amountLabel', { line: lt, name: name }),
        'aria-describedby': 'err-' + id
      });
      input.value = state.data.values[id] || '';
      input.addEventListener('input', function () {
        setValue(id, input.value);
        update();
      });
      var err = h('p', { class: 'err', id: 'err-' + id, hidden: true });
      ui.inputs[id] = { el: input, err: err, item: it };
      entry.appendChild(h('span', { class: 'cur', 'aria-hidden': 'true', text: '$' }));
      entry.appendChild(input);
      entry.appendChild(copyButton(function () {
        var p = parseMoney(input.value, !!it.allowNegative);
        return p.ok ? formatMoney(p.cents, true) : null;
      }, t('copy'), 'copiedStatus', lt));
      art.appendChild(entry);
      art.appendChild(err);
    } else {
      var out = h('output', { class: 'value', id: 'out-' + id, 'aria-label': t('amountLabel', { line: lt, name: name }) });
      ui.outputs[id] = { el: out, cents: 0 };
      entry.appendChild(h('span', { class: 'cur', 'aria-hidden': 'true', text: '$' }));
      entry.appendChild(out);
      entry.appendChild(copyButton(function () {
        var c = ui.outputs[id].cents;
        return c === null ? null : formatMoney(c, true);
      }, t('copy'), 'copiedStatus', lt));
      art.appendChild(entry);
    }

    if (it.memo) {
      var memo = h('input', {
        type: 'text', id: 'memo-' + id, class: 'memo', maxlength: String(MAX_TEXT), autocomplete: 'off',
        placeholder: t('memoPlaceholder'), 'aria-label': t('memoLabel', { line: lt, name: name })
      });
      memo.value = state.data.values[id + ':memo'] || '';
      memo.addEventListener('input', function () { setValue(id + ':memo', memo.value); });
      art.appendChild(h('div', { class: 'entry entry-memo' }, memo,
        copyButton(function () { return memo.value; }, t('copyMemo'), 'copiedMemoStatus', lt)));
    }

    if (it.helper === 'homePct') art.appendChild(renderHomePct(id));

    var prev = h('p', { class: 'prev', hidden: true });
    ui.prev[id] = prev;
    art.appendChild(prev);

    if (it.detail || it.quote) {
      var det = h('details', { class: 'detail' }, h('summary', { text: t('detailSummary') }));
      if (it.detail) append(det, paragraphs(fill(pick(it.detail), year)));
      if (it.quote) {
        var qsrc = sources.list[it.quote.src];
        det.appendChild(h('figure', { class: 'quote' },
          h('figcaption', { text: t('quoteFrom') }),
          h('blockquote', { lang: 'en', cite: qsrc ? qsrc.url : null, text: '“' + it.quote.text + '”' }),
          qsrc ? h('p', { class: 'quote-src' }, '— ', extLink(qsrc.url + (it.quote.anchor ? '#' + it.quote.anchor : ''), pick(qsrc.title))) : null
        ));
      }
      art.appendChild(det);
    }

    art.appendChild(h('div', { class: 'refs-wrap' }, h('span', { class: 'refs-label', text: t('refs') + ':' }), refList(it.refs)));
    return art;
  }

  /* ---- 自宅オフィスの割合の補助 ---- */
  function renderHomePct(id) {
    var key = id + ':pct';
    var input = h('input', {
      type: 'text', id: 'pct-' + id, class: 'pct', inputmode: 'decimal', autocomplete: 'off',
      placeholder: '0', 'aria-label': t('homePctLabel')
    });
    input.value = state.data.values[key] || '';
    var suggest = h('span', { class: 'helper-suggest', id: 'pct-suggest-' + id });
    var apply = h('button', { type: 'button', class: 'btn', id: 'pct-apply-' + id, text: t('homePctApply'), disabled: true });
    var err = h('p', { class: 'err', hidden: true, text: t('invalidPercent') });
    ui.helper = { id: id, input: input, suggest: suggest, apply: apply, err: err, cents: null };
    input.addEventListener('input', function () { setValue(key, input.value); update(); });
    apply.addEventListener('click', function () {
      if (ui.helper.cents === null) return;
      var text = formatMoney(ui.helper.cents, true);
      ui.inputs[id].el.value = text;
      setValue(id, text);
      update();
    });
    return h('div', { class: 'helper' },
      h('label', { for: 'pct-' + id, text: t('homePctLabel') }),
      h('div', { class: 'helper-row' }, input, h('span', { 'aria-hidden': 'true', text: '%' }), suggest, apply),
      h('p', { class: 'helper-note', text: t('homePctHelp') }),
      err
    );
  }

  function setValue(key, text) {
    var s = String(text).slice(0, MAX_TEXT);
    if (s === '') delete state.data.values[key]; else state.data.values[key] = s;
    saveData();
  }

  /* ---- 上部 ---- */
  function renderHeader() {
    var langBtns = i18n.languages.map(function (l) {
      return h('button', {
        type: 'button', class: 'btn lang' + (state.lang === l.code ? ' on' : ''), id: 'lang-' + l.code,
        lang: l.code, 'aria-pressed': state.lang === l.code ? 'true' : 'false', text: l.label,
        onclick: function () { state.lang = l.code; saveUi(); render(); focusId('lang-' + l.code); }
      });
    });
    var sel = h('select', { id: 'year-select' });
    rates.supportedYears.forEach(function (y) {
      var o = h('option', { value: String(y), text: t('yearOption', { year: y }) });
      if (y === state.year) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () {
      var y = parseInt(sel.value, 10);
      if (!supportedYear(y)) return;
      loadYear(y); saveUi(); render(); focusId('year-select');
    });
    return h('header', { class: 'top' },
      h('div', { class: 'top-title' }, h('h1', { text: t('appTitle') }), h('p', { class: 'subtitle', text: t('appSubtitle') })),
      h('div', { class: 'top-controls' },
        h('div', { class: 'control', role: 'group', 'aria-label': t('language') }, langBtns),
        h('div', { class: 'control' }, h('label', { for: 'year-select', text: t('taxYear') }), sel)
      )
    );
  }

  function staleRates(year) {
    var out = [];
    var y = rates.years[year] || {};
    Object.keys(y).forEach(function (group) {
      Object.keys(y[group]).forEach(function (name) {
        var e = y[group][name];
        if (e && e.valueYear && e.valueYear !== year && name.indexOf('published') !== 0) {
          out.push({ path: group + '.' + name, valueYear: e.valueYear });
        }
      });
    });
    return out;
  }

  function renderNotices() {
    var year = state.year;
    var formYear = rates.formEdition.t2125;
    /* 免責は index.html に日英の両方で固定表示してあるので、ここでは出さない */
    var box = h('section', { class: 'notices', 'aria-label': t('scopeTitle') });

    var pending = year > formYear;
    var yn = h('div', { class: 'notice ' + (pending ? 'notice-warn' : 'notice-info'), id: 'year-notice' },
      h('p', { text: t(pending ? 'noticeFormsPending' : 'noticeFormsCurrent', { formYear: formYear, year: year, checked: rates.lastChecked }) })
    );
    var stale = staleRates(year);
    if (stale.length) {
      yn.appendChild(h('p', { class: 'notice-sub', text: t('noticeRatesTitle', { year: year }) }));
      var ul = h('ul');
      stale.forEach(function (s) {
        ul.appendChild(h('li', { text: t('noticeRateRow', { label: t('rateLabel.' + s.path), valueYear: s.valueYear, year: year }) }));
      });
      yn.appendChild(ul);
    }
    box.appendChild(yn);

    if (!store.ok) box.appendChild(h('div', { class: 'notice notice-warn', id: 'storage-notice' }, h('p', { text: t('storageUnavailable') })));

    box.appendChild(h('div', { class: 'notice notice-info' },
      h('h2', { text: t('scopeTitle') }),
      h('p', { text: t('scopeBody') }),
      h('p', { text: t('scopeOut') })
    ));
    return box;
  }

  function renderSummary() {
    var wrap = h('nav', { class: 'summary', 'aria-label': t('summaryTitle') });
    forms.summary.forEach(function (id) {
      var it = items[id];
      var value = h('span', { class: 'card-value', id: 'card-value-' + id });
      var prev = h('span', { class: 'card-prev', hidden: true });
      var target = (state.mode === 'transfer' ? 'rec-' : 'item-') + id;
      var a = h('a', { class: 'card', href: '#' + target, id: 'card-' + id, title: t('jumpTo', { name: pick(it.name) }) },
        h('span', { class: 'card-label', text: pick(it.name) }),
        h('span', { class: 'card-line', text: t('line') + ' ' + lineOf(it) }),
        value, prev);
      a.addEventListener('click', function () { root.setTimeout(function () { focusId(target); }, 0); });
      ui.cards[id] = { value: value, prev: prev };
      wrap.appendChild(a);
    });
    return wrap;
  }

  function sectionVisible(sec) {
    var meta = forms.sections[sec.id];
    return !!meta && isVisible(meta, state.data.settings);
  }

  function renderNav() {
    var ul = h('ul');
    ul.appendChild(h('li', null, h('a', { href: '#settings', text: t('navSettings') })));
    profile.sections.forEach(function (sec) {
      if (!sectionVisible(sec)) return;
      ul.appendChild(h('li', null, h('a', { href: '#section-' + sec.id, text: pick(forms.sections[sec.id].title) })));
    });
    ul.appendChild(h('li', null, h('a', { href: '#data', text: t('navData') })));
    ul.appendChild(h('li', null, h('a', { href: '#sources', text: t('navSources') })));
    return h('nav', { class: 'toc', 'aria-label': t('navTitle') }, h('h2', { text: t('navTitle') }), ul);
  }

  function renderHowTo() {
    return h('section', { class: 'panel', id: 'how' },
      h('h2', { text: t('howTitle') }),
      h('ol', null, h('li', { text: t('how1') }), h('li', { text: t('how2') }), h('li', { text: t('how3') }), h('li', { text: t('how4') })),
      h('p', { class: 'safety', text: t('howSafety') }),
      h('p', { class: 'profile-note' }, h('strong', { text: t('profileNote') + '（' + pick(profile.name) + '）: ' }), pick(profile.note))
    );
  }

  function radioGroup(name, legend, options, current, onChange) {
    var fs = h('fieldset', { class: 'choice' }, h('legend', { text: legend }));
    options.forEach(function (o) {
      var id = name + '-' + o.value;
      var input = h('input', { type: 'radio', name: name, id: id, value: o.value });
      if (o.value === current) input.checked = true;
      input.addEventListener('change', function () { if (input.checked) onChange(o.value, id); });
      fs.appendChild(h('label', { class: 'radio', for: id }, input, h('span', { text: o.label })));
    });
    return fs;
  }

  function renderSettings() {
    var s = state.data.settings;
    var year = state.year;
    var sec = h('section', { class: 'panel', id: 'settings' }, h('h2', { text: t('settingsTitle') }));

    sec.appendChild(radioGroup('incomeType', t('incomeType'), [
      { value: 'business', label: t('incomeTypeBusiness') },
      { value: 'professional', label: t('incomeTypeProfessional') }
    ], s.incomeType, function (v, id) { s.incomeType = v; saveData(); render(); focusId(id); }));
    sec.appendChild(h('p', { class: 'help', text: t('incomeTypeHelp') }));

    sec.appendChild(radioGroup('gstMode', t('gstMode'), [
      { value: 'none', label: t('gstNone') },
      { value: 'regular', label: t('gstRegular') },
      { value: 'quick', label: t('gstQuick') }
    ], s.gstMode, function (v, id) { s.gstMode = v; saveData(); render(); focusId(id); }));
    var helpKey = s.gstMode === 'quick' ? 'gstHelpQuick' : (s.gstMode === 'regular' ? 'gstHelpRegular' : 'gstHelpNone');
    sec.appendChild(h('p', { class: 'help', id: 'gst-help', text: fill(t(helpKey), year) }));

    var gstRefs = [{ src: 't2125-pdf' }, { src: 't4002-ch3', anchor: 'tocch3c' }, { src: 'gst-register' }, { src: 'gst-calculator' }, { src: 'eta-148' }];
    if (s.gstMode === 'quick') gstRefs.push({ src: 'rc4058' });
    sec.appendChild(h('div', { class: 'refs-wrap' }, h('span', { class: 'refs-label', text: t('gstRefs') + ':' }), refList(gstRefs)));
    return sec;
  }

  function renderSection(sec) {
    if (!sectionVisible(sec)) return null;
    var meta = forms.sections[sec.id];
    var el = h('section', { class: 'section', id: 'section-' + sec.id },
      h('h2', { text: pick(meta.title) }),
      meta.intro ? h('p', { class: 'intro', text: fill(pick(meta.intro), state.year) }) : null
    );
    sec.items.forEach(function (id) { append(el, renderItem(id)); });
    return el;
  }

  /* ---- 確認の一手間（ブラウザの confirm は使わない） ---- */
  function confirmBox(host, message, yesLabel, onYes) {
    clear(host);
    host.hidden = false;
    var yes = h('button', { type: 'button', class: 'btn btn-danger confirm-yes', text: yesLabel });
    var no = h('button', { type: 'button', class: 'btn confirm-no', text: t('cancel') });
    yes.addEventListener('click', function () { clear(host); host.hidden = true; onYes(); });
    no.addEventListener('click', function () { clear(host); host.hidden = true; });
    host.appendChild(h('p', { text: message }));
    host.appendChild(h('div', { class: 'btn-row' }, yes, no));
    no.focus();
  }

  /* ---- 書き出し ---- */
  function download(filename, text) {
    var blob = new root.Blob([text], { type: 'application/json' });
    var url = root.URL.createObjectURL(blob);
    var a = h('a', { href: url, download: filename, class: 'clip-helper' });
    doc.body.appendChild(a);
    a.click();
    doc.body.removeChild(a);
    root.setTimeout(function () { root.URL.revokeObjectURL(url); }, 10000);
  }

  function aadFor(taxYear) { return FORMAT + '|' + FORMAT_VERSION + '|' + taxYear; }

  function doExport(encrypt, pw1, pw2) {
    var year = state.year;
    var filename = 'ca-tax-guide-' + year + '.private.json';
    var head = { format: FORMAT, version: FORMAT_VERSION, taxYear: year, province: 'ON', exportedAt: new Date().toISOString() };
    var inner = { values: state.data.values, settings: state.data.settings };

    if (!encrypt) {
      head.encrypted = false;
      head.data = inner;
      download(filename, JSON.stringify(head, null, 2) + '\n');
      setStatus(t('exportDone', { file: filename }), false);
      return root.Promise.resolve(true);
    }
    if (pw1.length < MIN_PASSWORD) { setStatus(t('errPasswordShort'), true); return root.Promise.resolve(false); }
    if (pw1 !== pw2) { setStatus(t('errPasswordMismatch'), true); return root.Promise.resolve(false); }
    return TG.crypto.encrypt(JSON.stringify(inner), pw1, aadFor(year)).then(function (box) {
      head.encrypted = true;
      head.kdf = box.kdf;
      head.cipher = box.cipher;
      head.ciphertext = box.ciphertext;
      download(filename, JSON.stringify(head, null, 2) + '\n');
      setStatus(t('exportDoneEncrypted', { file: filename }), false);
      return true;
    }, function () {
      setStatus(t('cryptoUnavailable'), true);
      return false;
    });
  }

  /* ---- 読み込み ---- */
  function readFileText(file) {
    return new root.Promise(function (resolve, reject) {
      if (!file) { reject(new Error('errNoFile')); return; }
      if (file.size > MAX_FILE_BYTES) { reject(new Error('errFileTooBig')); return; }
      var fr = new root.FileReader();
      fr.onload = function () { resolve(String(fr.result)); };
      fr.onerror = function () { reject(new Error('errRead')); };
      fr.readAsText(file);
    });
  }

  /* ファイルの文字列 → { taxYear, data }。失敗は Error(文言のキー) */
  function parseExport(text, password) {
    var obj;
    try { obj = JSON.parse(text); } catch (e) { return root.Promise.reject(new Error('errNotOurFile')); }
    if (!obj || typeof obj !== 'object' || obj.format !== FORMAT) return root.Promise.reject(new Error('errNotOurFile'));
    if (typeof obj.version !== 'number' || obj.version < 1) return root.Promise.reject(new Error('errNotOurFile'));
    if (obj.version > FORMAT_VERSION) return root.Promise.reject(new Error('errVersion'));
    var taxYear = obj.taxYear;
    if (typeof taxYear !== 'number' || taxYear % 1 !== 0 || taxYear < 2000 || taxYear > 2100) return root.Promise.reject(new Error('errNotOurFile'));

    if (obj.encrypted !== true) {
      return root.Promise.resolve({ taxYear: taxYear, data: sanitizeData(obj.data) });
    }
    if (!TG.crypto.available()) return root.Promise.reject(new Error('cryptoUnavailable'));
    if (!password) return root.Promise.reject(new Error('errNeedPassword'));
    return TG.crypto.decrypt(obj, password, aadFor(taxYear)).then(function (plain) {
      var inner;
      try { inner = JSON.parse(plain); } catch (e) { throw new Error('errDecrypt'); }
      return { taxYear: taxYear, data: sanitizeData(inner) };
    }, function (e) {
      throw new Error(e && e.message === 'bad-format' ? 'errNotOurFile' : 'errDecrypt');
    });
  }

  function showError(e, vars) {
    var key = (e && e.message) || 'errRead';
    setStatus(t(Object.prototype.hasOwnProperty.call(i18n.en, key) ? key : 'errRead', vars), true);
  }

  function renderDataPanel() {
    var year = state.year;
    var canEncrypt = TG.crypto && TG.crypto.available();
    var sec = h('section', { class: 'panel', id: 'data' },
      h('h2', { text: t('dataTitle') }),
      h('p', { text: t('dataWhere') }),
      h('p', { text: t('dataShared') })
    );

    /* 書き出し */
    var encBox = h('input', { type: 'checkbox', id: 'export-encrypt' });
    encBox.checked = !!canEncrypt;
    if (!canEncrypt) encBox.disabled = true;
    var pw1 = h('input', { type: 'password', id: 'export-password', autocomplete: 'new-password' });
    var pw2 = h('input', { type: 'password', id: 'export-password2', autocomplete: 'new-password' });
    var pwWrap = h('div', { class: 'fields', id: 'export-password-fields' },
      h('label', { for: 'export-password', text: t('password') }), pw1,
      h('label', { for: 'export-password2', text: t('passwordAgain') }), pw2,
      h('p', { class: 'help', text: t('passwordNote') })
    );
    var plainWarn = h('p', { class: 'warn-text', id: 'export-plain-warn', text: t('exportPlainWarn') });
    function syncEnc() { pwWrap.hidden = !encBox.checked; plainWarn.hidden = encBox.checked; }
    encBox.addEventListener('change', syncEnc);
    syncEnc();
    var exportBtn = h('button', { type: 'button', class: 'btn btn-primary', id: 'export-button', text: t('exportButton') });
    exportBtn.addEventListener('click', function () {
      exportBtn.disabled = true;
      doExport(encBox.checked, pw1.value, pw2.value).then(function (done) {
        exportBtn.disabled = false;
        if (done) { pw1.value = ''; pw2.value = ''; }
      });
    });
    sec.appendChild(h('div', { class: 'sub' },
      h('h3', { text: t('exportTitle', { year: year }) }),
      canEncrypt ? null : h('p', { class: 'warn-text', text: t('cryptoUnavailable') }),
      h('label', { class: 'radio', for: 'export-encrypt' }, encBox, h('span', { text: t('exportEncrypt') })),
      pwWrap, plainWarn,
      h('div', { class: 'btn-row' }, exportBtn)
    ));

    /* 読み込み */
    var impFile = h('input', { type: 'file', id: 'import-file', accept: '.json,application/json' });
    var impPw = h('input', { type: 'password', id: 'import-password', autocomplete: 'off' });
    var impConfirm = h('div', { class: 'confirm', id: 'import-confirm', hidden: true });
    var impBtn = h('button', { type: 'button', class: 'btn btn-primary', id: 'import-button', text: t('importButton') });
    impBtn.addEventListener('click', function () {
      readFileText(impFile.files && impFile.files[0]).then(function (text) {
        return parseExport(text, impPw.value);
      }).then(function (res) {
        if (!supportedYear(res.taxYear)) { setStatus(t('errYearUnsupported', { year: res.taxYear }), true); return; }
        function apply() {
          store.set('year:' + res.taxYear, res.data);
          loadYear(res.taxYear);
          saveUi();
          render();
          setStatus(t('importDone', { year: res.taxYear }), false);
          focusId('data');
        }
        var existing = sanitizeData(store.get('year:' + res.taxYear));
        if (res.taxYear === state.year) existing = state.data;
        if (hasEntries(existing)) confirmBox(impConfirm, t('importOverwrite', { year: res.taxYear }), t('importOverwriteYes'), apply);
        else apply();
      }).then(null, function (e) { showError(e); });
    });
    sec.appendChild(h('div', { class: 'sub' },
      h('h3', { text: t('importTitle') }),
      h('div', { class: 'fields' },
        h('label', { for: 'import-file', text: t('importFile') }), impFile,
        h('label', { for: 'import-password', text: t('importPassword') }), impPw),
      h('div', { class: 'btn-row' }, impBtn),
      impConfirm
    ));

    /* 前年比 */
    var prevFile = h('input', { type: 'file', id: 'prev-file', accept: '.json,application/json' });
    var prevPw = h('input', { type: 'password', id: 'prev-password', autocomplete: 'off' });
    var prevBtn = h('button', { type: 'button', class: 'btn btn-primary', id: 'prev-button', text: t('prevButton') });
    var prevClear = h('button', { type: 'button', class: 'btn', id: 'prev-clear', text: t('prevClear') });
    prevClear.disabled = !state.prev;
    prevBtn.addEventListener('click', function () {
      readFileText(prevFile.files && prevFile.files[0]).then(function (text) {
        return parseExport(text, prevPw.value);
      }).then(function (res) {
        if (res.taxYear >= state.year) { setStatus(t('errPrevYear', { fileYear: res.taxYear, year: state.year }), true); return; }
        state.prev = { taxYear: res.taxYear, data: res.data };
        store.set('prev:' + state.year, state.prev);
        render();
        setStatus(t('prevLoaded', { year: res.taxYear }), false);
        focusId('data');
      }).then(null, function (e) { showError(e); });
    });
    prevClear.addEventListener('click', function () {
      state.prev = null;
      store.remove('prev:' + state.year);
      render();
      setStatus(t('prevCleared'), false);
      focusId('data');
    });
    sec.appendChild(h('div', { class: 'sub' },
      h('h3', { text: t('prevTitle') }),
      h('p', { text: t('prevHelp') }),
      h('p', { class: 'prev-state', id: 'prev-state', text: state.prev ? t('prevCurrent', { year: state.prev.taxYear }) : t('prevNone') }),
      h('div', { class: 'fields' },
        h('label', { for: 'prev-file', text: t('prevFile') }), prevFile,
        h('label', { for: 'prev-password', text: t('importPassword') }), prevPw),
      h('div', { class: 'btn-row' }, prevBtn, prevClear)
    ));

    /* 全部消す */
    var wipeConfirm = h('div', { class: 'confirm', id: 'wipe-confirm', hidden: true });
    var wipeBtn = h('button', { type: 'button', class: 'btn btn-danger', id: 'wipe-button', text: t('wipeButton') });
    wipeBtn.addEventListener('click', function () {
      confirmBox(wipeConfirm, t('wipeConfirm'), t('wipeYes'), function () {
        store.clearAll();
        state.data = emptyData();
        state.prev = null;
        state.transfer = emptyTransfer();
        state.year = rates.defaultYear;
        render();
        setStatus(t('wipeDone'), false);
        focusId('data');
      });
    });
    sec.appendChild(h('div', { class: 'sub sub-danger' },
      h('h3', { text: t('wipeTitle') }),
      h('p', { text: t('wipeHelp') }),
      h('div', { class: 'btn-row' }, wipeBtn),
      wipeConfirm
    ));
    return sec;
  }

  /* ================================================================== *
   * 貼り付けモードと照合
   *
   * ここでも申告ソフトには一切触れません。金額を入れた行だけを並べ、
   * 利用者が「コピー」して自分で貼り付け、最後に合計を自分で見比べます。
   * ================================================================== */
  function renderModeSwitch() {
    function button(mode, key) {
      var on = state.mode === mode;
      return h('button', {
        type: 'button', class: 'btn mode-btn' + (on ? ' on' : ''), id: 'mode-' + mode,
        'aria-pressed': on ? 'true' : 'false', text: t(key),
        onclick: function () {
          if (state.mode === mode) return;
          state.mode = mode; saveUi(); render(); focusId('mode-' + mode);
        }
      });
    }
    return h('div', { class: 'mode', role: 'group', 'aria-label': t('modeLabel') },
      button('entry', 'modeEntry'), button('transfer', 'modeTransfer'));
  }

  /* 貼り付ける行：対応表で mode が paste の区画にある、金額の入った入力行 */
  function transferPlan() {
    var settings = state.data.settings;
    var groups = [];
    var invalid = [];
    profile.sections.forEach(function (sec) {
      if (sec.mode !== 'paste' || !sectionVisible(sec)) return;
      var rows = [];
      sec.items.forEach(function (id) {
        var it = items[id];
        if (!it || it.kind !== 'input' || !isVisible(it, settings)) return;
        var p = parseMoney(state.data.values[id], !!it.allowNegative);
        if (!p.ok) { invalid.push(lineText(it)); return; }
        if (p.empty) return;
        rows.push({
          id: id, item: it, lt: lineText(it), plain: formatMoney(p.cents, true), shown: formatMoney(p.cents, false),
          memo: it.memo ? (state.data.values[id + ':memo'] || '') : ''
        });
      });
      if (rows.length) groups.push({ sec: sec, rows: rows });
    });
    return { groups: groups, invalid: invalid };
  }

  function isDone(row) { return state.transfer.done[row.id] === row.plain; }

  function refreshTransfer() {
    var tr = ui.transfer;
    if (!tr) return;
    var done = 0;
    tr.rows.forEach(function (row) {
      var ok = isDone(row);
      var old = state.transfer.done[row.id];
      if (ok) done += 1;
      row.li.className = 'tr-row' + (ok ? ' tr-done' : '');
      row.check.checked = ok;
      row.changed.hidden = ok || old === undefined;
      row.changed.textContent = (ok || old === undefined) ? '' : t('transferChanged', { old: old });
    });
    tr.progress.textContent = t('transferProgress', { total: tr.rows.length, done: done });
    tr.bar.max = tr.rows.length || 1;
    tr.bar.value = done;
  }

  function nextUndone(row) {
    var rows = ui.transfer.rows;
    var at = rows.indexOf(row);
    var i;
    for (i = at + 1; i < rows.length; i += 1) { if (!isDone(rows[i])) return rows[i]; }
    for (i = 0; i < at; i += 1) { if (!isDone(rows[i])) return rows[i]; }
    return null;
  }

  function renderTransferRow(row) {
    var it = row.item;
    var name = pick(it.name);
    var official = officialOf(it);
    var copy = h('button', { type: 'button', class: 'btn btn-primary copy', id: 'tr-copy-' + row.id, text: t('copy') });
    var check = h('input', { type: 'checkbox', id: 'tr-done-' + row.id, 'aria-label': t('transferDoneLabel', { line: row.lt, name: name }) });
    var changed = h('p', { class: 'stale', id: 'tr-changed-' + row.id, hidden: true });

    copy.addEventListener('click', function () {
      copyText(row.plain).then(function () {
        state.transfer.done[row.id] = row.plain;
        saveTransfer();
        refreshTransfer();
        flashCopied(copy, t('copy'));
        var next = nextUndone(row);
        if (next) {
          setStatus(t('copiedStatus', { line: row.lt, value: row.plain }), false);
          next.copy.focus();
        } else {
          setStatus(t('transferAllDone'), false);
          focusId('reconcile');
        }
      }, function () { setStatus(t('copyFailed'), true); });
    });
    check.addEventListener('change', function () {
      if (check.checked) state.transfer.done[row.id] = row.plain;
      else delete state.transfer.done[row.id];
      saveTransfer();
      refreshTransfer();
    });

    var li = h('li', { class: 'tr-row', id: 'tr-' + row.id },
      h('div', { class: 'item-head' }, h('span', { class: 'line', text: row.lt }), h('h4', { text: name })),
      (official && (state.lang !== 'en' || official !== name)) ? h('p', { class: 'official' },
        h('span', { class: 'official-label', text: t('formWording') + ': ' }), h('span', { lang: 'en', text: official })) : null,
      profileFieldNodes(row.id),
      h('div', { class: 'entry' },
        h('span', { class: 'cur', 'aria-hidden': 'true', text: '$' }),
        h('output', { class: 'value', id: 'tr-value-' + row.id, text: row.shown }),
        copy,
        h('label', { class: 'tr-check', for: 'tr-done-' + row.id }, check, h('span', { text: t('transferDone') }))),
      row.memo ? h('div', { class: 'entry entry-memo' },
        h('span', { class: 'tr-memo', id: 'tr-memo-' + row.id, text: row.memo }),
        copyButton(function () { return row.memo; }, t('copyMemo'), 'copiedMemoStatus', row.lt)) : null,
      changed
    );
    row.li = li; row.copy = copy; row.check = check; row.changed = changed;
    return li;
  }

  function renderTransfer() {
    var plan = transferPlan();
    var product = profile.product || {};
    var sec = h('section', { class: 'panel', id: 'transfer' }, h('h2', { text: t('transferTitle', { name: pick(profile.name) }) }));

    var steps = h('ol');
    if (product.section) {
      steps.appendChild(h('li', null,
        t('transferStep1a', { name: pick(profile.name) }), h('span', { lang: 'en', text: '“' + product.section + '”' }), t('transferStep1b'),
        ' ', sourceLink(product.src),
        product.first ? h('p', { class: 'help', text: pick(product.first) }) : null));
    }
    steps.appendChild(h('li', { text: t('transferStep2') }));
    steps.appendChild(h('li', { text: t('transferStep3') }));
    sec.appendChild(steps);
    sec.appendChild(h('p', { class: 'help', text: t('transferFormat') }));
    sec.appendChild(h('p', { class: 'profile-note' }, h('strong', { text: t('profileNote') + ': ' }), pick(profile.note)));
    sec.appendChild(h('p', { class: 'safety', text: t('howSafety') }));

    if (plan.invalid.length) {
      sec.appendChild(h('div', { class: 'notice notice-warn', id: 'transfer-invalid' },
        h('p', { text: t('transferInvalid', { lines: plan.invalid.join('、') }) })));
    }

    var rows = [];
    plan.groups.forEach(function (g) { rows = rows.concat(g.rows); });
    if (!rows.length) {
      sec.appendChild(h('p', { class: 'tr-empty', id: 'transfer-empty', text: t('transferEmpty') }));
      return sec;
    }

    var progress = h('span', { id: 'transfer-progress', role: 'status' });
    var bar = h('progress', { id: 'transfer-bar', max: String(rows.length), value: '0', 'aria-label': t('transferTitle', { name: pick(profile.name) }) });
    var reset = h('button', { type: 'button', class: 'btn', id: 'transfer-reset', text: t('transferReset') });
    reset.addEventListener('click', function () {
      state.transfer.done = {};
      saveTransfer();
      refreshTransfer();
      setStatus(t('transferResetDone'), false);
    });
    sec.appendChild(h('div', { class: 'tr-progress' }, bar, progress, reset));

    plan.groups.forEach(function (g) {
      var screen = profile.screens && profile.screens[g.sec.id];
      var head = h('div', { class: 'tr-group-head' }, h('h3', { text: pick(forms.sections[g.sec.id].title) }));
      if (screen) {
        head.appendChild(h('p', { class: 'ws-hint' },
          h('span', { class: 'ws-hint-label', text: t('wsScreen', { name: pick(profile.name) }) + ': ' }),
          h('strong', { lang: 'en', text: screen.name }), ' ', sourceLink(screen.src)));
      }
      var ol = h('ol', { class: 'tr-list' });
      g.rows.forEach(function (row) { ol.appendChild(renderTransferRow(row)); });
      sec.appendChild(h('div', { class: 'tr-group', id: 'tr-group-' + g.sec.id }, head, ol));
    });

    ui.transfer = { rows: rows, progress: progress, bar: bar };
    return sec;
  }

  /* ---- 照合 ---- */
  function renderReconcile() {
    var settings = state.data.settings;
    var sec = h('section', { class: 'panel', id: 'reconcile', tabindex: '-1' },
      h('h2', { text: t('recTitle') }),
      h('p', { text: t('recIntro', { name: pick(profile.name) }) }),
      h('p', { class: 'help', text: t('recIntro2') })
    );
    var summary = h('p', { class: 'rec-summary', id: 'rec-summary', role: 'status' });
    var list = h('ol', { class: 'rec-list' });
    var rows = [];

    (profile.reconcile || []).forEach(function (chk) {
      var it = Object.prototype.hasOwnProperty.call(items, chk.id) ? items[chk.id] : null;
      if (!it || !isVisible(it, settings)) return;
      var lt = lineText(it);
      var name = pick(it.name);
      var official = officialOf(it);
      var also = chk.also && items[chk.also] ? lineOf(items[chk.also]) : '';
      var tool = h('output', { class: 'value', id: 'rec-tool-' + chk.id });
      var input = h('input', {
        type: 'text', id: 'rec-in-' + chk.id, class: 'amount', inputmode: 'decimal', autocomplete: 'off',
        spellcheck: 'false', placeholder: '0.00', 'aria-label': t('recInputLabel', { line: lt, name: name }),
        'aria-describedby': 'rec-result-' + chk.id
      });
      input.value = state.transfer.rec[chk.id] || '';
      input.addEventListener('input', function () {
        var s = input.value.slice(0, 20);
        if (s === '') delete state.transfer.rec[chk.id]; else state.transfer.rec[chk.id] = s;
        saveTransfer();
        updateReconcile(evaluate(state.data, state.year));
      });
      var result = h('p', { class: 'rec-result', id: 'rec-result-' + chk.id });
      var hints = h('ul', { class: 'rec-hints', id: 'rec-hints-' + chk.id, hidden: true });
      var li = h('li', { class: 'rec-row', id: 'rec-' + chk.id, tabindex: '-1' },
        h('div', { class: 'item-head' }, h('span', { class: 'line', text: lt }), h('h3', { text: name })),
        (official && (state.lang !== 'en' || official !== name)) ? h('p', { class: 'official' },
          h('span', { class: 'official-label', text: t('formWording') + ': ' }), h('span', { lang: 'en', text: official })) : null,
        also ? h('p', { class: 'official', text: t('recAlso', { line: also }) }) : null,
        h('div', { class: 'rec-grid' },
          h('span', { class: 'rec-label', text: t('recTool') }),
          h('span', { class: 'rec-cell' }, h('span', { class: 'cur', 'aria-hidden': 'true', text: '$' }), tool),
          h('label', { class: 'rec-label', for: 'rec-in-' + chk.id, text: t('recTheirs', { name: pick(profile.name) }) }),
          h('span', { class: 'rec-cell' }, h('span', { class: 'cur', 'aria-hidden': 'true', text: '$' }), input)),
        result, hints
      );
      list.appendChild(li);
      rows.push({ chk: chk, item: it, li: li, tool: tool, input: input, result: result, hints: hints });
    });

    var clearBtn = h('button', { type: 'button', class: 'btn', id: 'rec-clear', text: t('recClear') });
    clearBtn.addEventListener('click', function () {
      state.transfer.rec = {};
      saveTransfer();
      rows.forEach(function (r) { r.input.value = ''; });
      updateReconcile(evaluate(state.data, state.year));
      setStatus(t('recCleared'), false);
    });

    sec.appendChild(summary);
    sec.appendChild(list);
    sec.appendChild(h('div', { class: 'btn-row' }, clearBtn));
    ui.rec = { rows: rows, summary: summary };
    return sec;
  }

  function signedMoney(cents) { return (cents > 0 ? '+' : '') + formatMoney(cents, false); }

  /* 差額から、怪しい行の見当を付ける（決めつけない。可能性として出す） */
  function reconcileHints(chk, diff, cur, aboveOk) {
    var out = [];
    (chk.parts || []).forEach(function (part) {
      var it = items[part.id];
      if (!it || !isVisible(it, state.data.settings)) return;
      var v = cur.value(part.id);
      if (!v) return;
      var c = part.sign * v;
      var vars = { line: lineText(it), name: pick(it.name), value: formatMoney(v, false) };
      if (diff === -c) out.push(t('recHintMissing', vars));
      else if (diff === c) out.push(t('recHintDouble', vars));
    });
    if (Math.abs(diff) < 100) out.push(t('recHintCents'));
    if (!aboveOk && !chk.parts) out.push(t('recHintAbove'));
    if (chk.hint === 'home') out.push(t('recHintHome'));
    if (chk.hint === 'cpp') out.push(t('recHintCpp'));
    if (chk.parts && !out.length) out.push(t('recHintSection'));
    return out;
  }

  function updateReconcile(cur) {
    var rec = ui.rec;
    if (!rec) return;
    var counts = { match: 0, diff: 0, blank: 0 };
    var aboveOk = true;
    rec.rows.forEach(function (r) {
      var c = cur.value(r.chk.id);
      r.tool.textContent = c === null ? t('unconfirmed') : formatMoney(c, false);
      r.tool.classList.toggle('negative', c !== null && c < 0);
      var p = parseMoney(r.input.value, true);
      var kind, text;
      var hints = [];
      if (c === null) { kind = 'blank'; text = t('recUnconfirmed'); }
      else if (!p.ok) { kind = 'diff'; text = t('invalidAmount'); }
      else if (p.empty) { kind = 'blank'; text = t('recBlank'); }
      else if (p.cents === c) { kind = 'match'; text = t('recMatch'); }
      else {
        kind = 'diff';
        text = t('recDiff', { diff: signedMoney(p.cents - c) });
        hints = reconcileHints(r.chk, p.cents - c, cur, aboveOk);
      }
      counts[kind] += 1;
      if (kind !== 'match') aboveOk = false;
      r.input.setAttribute('aria-invalid', p.ok ? 'false' : 'true');
      r.li.className = 'rec-row rec-' + kind;
      r.li.setAttribute('data-state', kind);
      r.result.textContent = text;
      clear(r.hints);
      hints.forEach(function (s) { r.hints.appendChild(h('li', { text: s })); });
      r.hints.hidden = !hints.length;
    });
    var all = rec.rows.length > 0 && counts.match === rec.rows.length;
    rec.summary.textContent = all ? t('recAllMatch')
      : t('recSummary', { total: rec.rows.length, match: counts.match, diff: counts.diff, blank: counts.blank });
    rec.summary.className = 'rec-summary' + (all ? ' rec-all' : (counts.diff ? ' rec-some-diff' : ''));
    rec.summary.setAttribute('data-state', all ? 'match' : (counts.diff ? 'diff' : 'blank'));
  }

  function renderSources() {
    var tbody = h('tbody');
    Object.keys(sources.list).forEach(function (id) {
      var s = sources.list[id];
      tbody.appendChild(h('tr', null,
        h('td', null, extLink(s.url, pick(s.title)), h('span', { class: 'ref-meta', text: ' (' + s.publisher + ')' })),
        h('td', { text: s.taxYear ? String(s.taxYear) : t('yearAny') }),
        h('td', { text: s.checked }),
        h('td', { text: s.pageModified || '—' })
      ));
    });
    return h('section', { class: 'panel', id: 'sources' },
      h('h2', { text: t('sourcesTitle') }),
      h('p', { text: t('sourcesHelp') }),
      h('div', { class: 'table-wrap' }, h('table', null,
        h('thead', null, h('tr', null,
          h('th', { scope: 'col', text: t('colSource') }), h('th', { scope: 'col', text: t('colYear') }),
          h('th', { scope: 'col', text: t('colChecked') }), h('th', { scope: 'col', text: t('colModified') }))),
        tbody))
    );
  }

  function renderFooter() {
    return h('footer', { class: 'foot' },
      h('p', { text: t('footerLicense') }),
      h('p', { text: t('footerOffline') }),
      h('ul', { class: 'foot-links' },
        h('li', null, issueLink('problem', 'feedback-report', t('feedbackReport'))),
        h('li', null, issueLink('request', 'feedback-request', t('feedbackRequest'))),
        h('li', null, h('a', { id: 'feedback-repo', href: REPO_URL, target: '_blank', rel: 'noopener noreferrer', text: t('footerRepo') }))),
      h('p', { text: t('feedbackNote') })
    );
  }

  function focusId(id) {
    var el = doc.getElementById(id);
    if (el && typeof el.focus === 'function') { try { el.focus({ preventScroll: false }); } catch (e) { el.focus(); } }
  }

  function render() {
    var app = doc.getElementById('app');
    if (!app) return;
    ui = { inputs: {}, outputs: {}, prev: {}, cards: {}, helper: null, status: null, transfer: null, rec: null };
    doc.documentElement.lang = state.lang;
    doc.title = t('pageTitle');
    clear(app);
    app.setAttribute('data-ready', 'false');

    var entry = state.mode !== 'transfer';
    append(app, renderHeader());
    if (entry) append(app, renderNotices());
    append(app, renderSummary());
    ui.status = h('p', { class: 'status', id: 'status', role: 'status', 'aria-live': 'polite' });
    append(app, ui.status);
    append(app, renderModeSwitch());
    if (entry) {
      append(app, renderNav());
      append(app, renderHowTo());
      append(app, renderSettings());
      profile.sections.forEach(function (sec) { append(app, renderSection(sec)); });
      append(app, renderDataPanel());
      append(app, renderSources());
    } else {
      append(app, renderTransfer());
      append(app, renderReconcile());
    }
    append(app, renderFooter());

    update();
    app.setAttribute('data-ready', 'true');
  }

  function diffText(cur, prev) {
    var d = cur - prev;
    return (d > 0 ? '+' : '') + formatMoney(d, false);
  }

  function prevText(cur, prev, year) {
    var vars = { year: year, value: formatMoney(prev, false), diff: diffText(cur, prev) };
    if (prev !== 0) {
      var pct = Math.round((cur - prev) / Math.abs(prev) * 1000) / 10;
      vars.pct = (pct > 0 ? '+' : '') + pct.toFixed(1);
      return t('prevLinePct', vars);
    }
    return t('prevLine', vars);
  }

  /* 入力が変わるたびに呼ぶ：計算結果・エラー表示・前年比を更新する（画面は作り直さない） */
  function update() {
    var cur = evaluate(state.data, state.year);
    var prev = state.prev ? evaluate(state.prev.data, state.prev.taxYear) : null;

    Object.keys(ui.inputs).forEach(function (id) {
      var u = ui.inputs[id];
      var p = parseMoney(u.el.value, !!u.item.allowNegative);
      u.el.setAttribute('aria-invalid', p.ok ? 'false' : 'true');
      u.err.hidden = p.ok;
      u.err.textContent = p.ok ? '' : t(p.reason || 'invalidAmount');
    });

    Object.keys(ui.outputs).forEach(function (id) {
      var u = ui.outputs[id];
      var c = cur.value(id);
      u.cents = c;
      u.el.textContent = c === null ? t('unconfirmed') : formatMoney(c, false);
      u.el.classList.toggle('negative', c !== null && c < 0);
    });

    Object.keys(ui.prev).forEach(function (id) {
      var el = ui.prev[id];
      var c = cur.value(id);
      var pv = prev ? prev.value(id) : null;
      if (prev && c !== null && pv !== null) {
        el.textContent = prevText(c, pv, state.prev.taxYear);
        el.hidden = false;
      } else {
        el.textContent = '';
        el.hidden = true;
      }
    });

    Object.keys(ui.cards).forEach(function (id) {
      var u = ui.cards[id];
      var c = cur.value(id);
      var pv = prev ? prev.value(id) : null;
      u.value.textContent = c === null ? t('unconfirmed') : '$' + formatMoney(c, false);
      u.value.classList.toggle('negative', c !== null && c < 0);
      if (prev && c !== null && pv !== null) {
        u.prev.textContent = prevText(c, pv, state.prev.taxYear);
        u.prev.hidden = false;
      } else {
        u.prev.textContent = '';
        u.prev.hidden = true;
      }
    });

    if (ui.helper) {
      var hp = ui.helper;
      var p = parsePercent(hp.input.value);
      hp.err.hidden = p.ok;
      hp.input.setAttribute('aria-invalid', p.ok ? 'false' : 'true');
      var total = cur.value('7H');
      if (p.ok && !p.empty && total !== null) {
        hp.cents = mulDiv(total, 10000 - p.bp, 10000);
        hp.suggest.textContent = t('homePctSuggest', { value: '$' + formatMoney(hp.cents, false) });
        hp.apply.disabled = false;
      } else {
        hp.cents = null;
        hp.suggest.textContent = '';
        hp.apply.disabled = true;
      }
    }

    if (ui.transfer) refreshTransfer();
    if (ui.rec) updateReconcile(cur);
  }

  /* テストや利用者の確認用に、計算部分だけ外から呼べるようにしておく（個人データは持たない） */
  TG.calc = { evaluate: evaluate, parseMoney: parseMoney, formatMoney: formatMoney, sanitizeData: sanitizeData };

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : this);
