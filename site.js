// Noor website: language (English, Bangla, Bahasa Melayu) and small interactions. No tracking, no third parties.
//
// Language on a first visit: a browser set to Bangla or Malay gets that language; otherwise the visitor's region,
// read from the device's time zone (Bangladesh → Bangla; Malaysia and Brunei → Malay; everywhere else → English).
// This gives the same answer as an IP lookup without sending anything anywhere. A choice from the menu (or ?lang=)
// is remembered on this device.
(function () {
  'use strict';
  var LANGS = {
    en: { name: 'English', sub: 'English' },
    bn: { name: 'বাংলা', sub: 'Bangla' },
    ms: { name: 'Bahasa Melayu', sub: 'Malay' },
  };
  var KEY = 'noor.site.lang';
  var ZONES = { 'Asia/Dhaka': 'bn', 'Asia/Kuala_Lumpur': 'ms', 'Asia/Kuching': 'ms', 'Asia/Brunei': 'ms' };

  function stored() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function remember(lang) {
    try { localStorage.setItem(KEY, lang); } catch (e) {}
  }
  function detect() {
    var asked = new URLSearchParams(location.search).get('lang');
    if (asked && LANGS[asked]) { remember(asked); return asked; }
    var hash = location.hash.replace('#', '');
    if (hash === 'bn' || hash === 'ms') return hash; // old links such as privacy.html#bn
    var saved = stored();
    if (saved && LANGS[saved]) return saved;
    var prefs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    var first = String(prefs[0] || '').toLowerCase();
    if (first.indexOf('bn') === 0) return 'bn';
    if (first.indexOf('ms') === 0) return 'ms';
    var zone = '';
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    return ZONES[zone] || 'en';
  }

  // Pages give their translations in window.NOOR_I18N = { bn: {...}, ms: {...} }; English is in the page itself.
  var EN = {};
  function collectEnglish() {
    document.querySelectorAll('[data-t]').forEach(function (el) { EN[el.getAttribute('data-t')] = el.innerHTML; });
    document.querySelectorAll('[data-t-alt]').forEach(function (el) { EN['alt:' + el.getAttribute('data-t-alt')] = el.getAttribute('alt'); });
    document.querySelectorAll('[data-t-label]').forEach(function (el) { EN['label:' + el.getAttribute('data-t-label')] = el.getAttribute('aria-label'); });
    var title = document.querySelector('title');
    if (title && title.dataset.t) EN[title.dataset.t] = title.textContent;
  }

  function apply(lang) {
    var dict = (window.NOOR_I18N && window.NOOR_I18N[lang]) || {};
    var pick = function (k) { return lang === 'en' ? EN[k] : (dict[k] != null ? dict[k] : EN[k]); };
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-t]').forEach(function (el) {
      var v = pick(el.getAttribute('data-t'));
      if (v != null) el.innerHTML = v;
    });
    document.querySelectorAll('[data-t-alt]').forEach(function (el) {
      var v = pick('alt:' + el.getAttribute('data-t-alt'));
      if (v != null) el.setAttribute('alt', v);
    });
    document.querySelectorAll('[data-t-label]').forEach(function (el) {
      var v = pick('label:' + el.getAttribute('data-t-label'));
      if (v != null) el.setAttribute('aria-label', v);
    });
    var title = document.querySelector('title');
    if (title && title.dataset.t) document.title = pick(title.dataset.t);

    // Inline text given in every language (e.g. the Quran quote): show only the chosen one.
    document.querySelectorAll('[data-only]').forEach(function (el) { el.hidden = el.getAttribute('data-only') !== lang; });

    // Documents: one article per language; a language without its own article shows English with a short note.
    var docs = document.querySelectorAll('article[data-doc]');
    if (docs.length) {
      var has = Array.prototype.some.call(docs, function (a) { return a.getAttribute('data-doc') === lang; });
      var show = has ? lang : 'en';
      docs.forEach(function (a) { a.hidden = a.getAttribute('data-doc') !== show; });
      document.querySelectorAll('[data-fallback]').forEach(function (n) { n.hidden = has || n.getAttribute('data-fallback') !== lang; });
    }

    var btn = document.querySelector('.lang-btn .name');
    if (btn) btn.textContent = LANGS[lang].name;
    document.querySelectorAll('.lang-menu [data-lang]').forEach(function (b) {
      b.setAttribute('aria-checked', String(b.getAttribute('data-lang') === lang));
    });
  }

  function menu() {
    var root = document.querySelector('.lang');
    if (!root) return;
    var btn = root.querySelector('.lang-btn');
    var list = root.querySelector('.lang-menu');
    var items = function () { return Array.prototype.slice.call(list.querySelectorAll('[data-lang]')); };
    function open(focusFirst) {
      list.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      var current = items().filter(function (b) { return b.getAttribute('aria-checked') === 'true'; })[0] || items()[0];
      if (focusFirst) current.focus();
    }
    function close(focusButton) {
      list.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      if (focusButton) btn.focus();
    }
    btn.addEventListener('click', function () { list.hidden ? open(false) : close(false); });
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(true); }
    });
    list.addEventListener('keydown', function (e) {
      var all = items();
      var i = all.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); close(true); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); all[(i + 1) % all.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); all[(i - 1 + all.length) % all.length].focus(); }
      else if (e.key === 'Tab') close(false);
    });
    items().forEach(function (b) {
      b.addEventListener('click', function () {
        var lang = b.getAttribute('data-lang');
        remember(lang);
        apply(lang);
        close(true);
        if (location.search.indexOf('lang=') !== -1) history.replaceState(null, '', location.pathname + location.hash);
      });
    });
    document.addEventListener('click', function (e) { if (!root.contains(e.target)) close(false); });
  }

  // Features: the numbered list follows the panel in view (wide screens), and a tap scrolls to its panel.
  function features() {
    var list = document.querySelector('.features .list');
    if (!list || !('IntersectionObserver' in window)) return;
    var rows = list.querySelectorAll('li');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id;
        rows.forEach(function (li) { li.classList.toggle('on', li.getAttribute('data-for') === id); });
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    document.querySelectorAll('.features .panel[id]').forEach(function (p) { io.observe(p); });
  }

  collectEnglish();
  apply(detect());
  menu();
  features();
  document.documentElement.classList.add('ready');
})();
