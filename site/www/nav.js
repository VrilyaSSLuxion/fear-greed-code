/* V21: gemeinsame Reiter-Leiste für alle Seiten der Website (Startseite, Fear & Greed, Heatmap, Tools, Link-Seiten …).
   Einbinden: <nav class="apptabs" id="siteNav" data-page="heatmap"></nav> + <script src="../nav.js"></script>.
   V21b: zwei Zeilen – oben die Hauptseiten, darunter jede Link-Seite als eigener Reiter (kein „Mehr ▾“ mehr);
   rechts Sprache als Auswahl „DE ▾“ und „📖 Handbuch“ (Inhalt je Seite aus window.PAGE_MANUAL = { de, en, ar } bzw. window.siteManual()).
   data-nolang = Seite hat eine eigene Sprachwahl, data-noman = Seite hat einen eigenen Handbuch-Knopf.
   Sprache: gilt für alle Seiten (sessionStorage „site_lang“; ohne Wahl die Start-Sprache der Fear-&-Greed-Seite, sonst Englisch).
   Seiten, die selbst übersetzen, hören auf das Ereignis „sitelang“ (event.detail = 'de' | 'en' | 'ar'). */
(function () {
  var me = document.currentScript, base = me ? me.src.replace(/nav\.js(\?.*)?$/, '') : '../';
  var L = { de: 0, en: 1, ar: 2 };
  var MAIN = [
    ['home', '', ['Start', 'Home', 'الرئيسية']],
    ['github', '', ['GitHub', 'GitHub', 'GitHub'], 'https://github.com/VrilyaSSLuxion'],   // V22: eigener Reiter (öffnet das GitHub-Profil in neuem Tab)
    ['fear-greed', 'fear-greed/', ['Fear & Greed', 'Fear & Greed', 'Fear & Greed']],
    ['heatmap', 'heatmap/', ['Liquidation Heatmap', 'Liquidation Heatmap', 'خريطة التصفيات']],
    ['tools', 'tools/', ['Trading Tools', 'Trading Tools', 'أدوات التداول']],
    ['windows-tools', 'windows-tools/', ['Windows Tools', 'Windows Tools', 'أدوات ويندوز']],   // 07.12.2026: Programme/Web-Apps für PC und Handy (z. B. AAACHILM)
    ['lernen', 'lernen/', ['Lernen', 'Education', 'التعليم']],   // 07.12.2026: Lern-Projekte für Kinder (z. B. ABC-Lern-Tafeln)
    ['spiele', 'spiele/', ['Spiele', 'Games', 'ألعاب']],   // 26.12.2026: eigene Browser-Spiele (z. B. Snowboard)
    ['youtube', 'youtube/', ['YouTube', 'YouTube', 'يوتيوب']],
    ['accounts', 'accounts/', ['Accounts', 'Accounts', 'الحسابات']],
    // V23 live (06.12.2026): kein Test-Reiter, bis es wieder eine Testversion gibt
    // ['testv', '', ['🧪 Testversion V23 – neu', '🧪 Test version V23 – new', '🧪 النسخة التجريبية V23'], 'https://vrilyassluxion.github.io/test/', 'navtestv']   // Reiter zur neuesten Testversion (neuer Tab, in der Testversion selbst ausgeblendet)
  ];
  var MORE = [
    ['playlisten', 'playlisten/', ['Playlisten', 'Playlists', 'قوائم التشغيل']],
    ['strategien', 'strategien/', ['Strategien', 'Strategies', 'الاستراتيجيات']],
    ['indikatoren', 'indikatoren/', ['Indikatoren', 'Indicators', 'المؤشرات']],
    ['ea-creators', 'ea-creators/', ['EA-Creators', 'EA creators', 'مطوّرو الروبوتات']],
    ['interviews', 'interviews/', ['Interviews', 'Interviews', 'المقابلات']],
    ['kurse', 'kurse/', ['Kurse', 'Courses', 'الدورات']],
    ['anbieter', 'anbieter/', ['Indikatoren & EAs', 'Indicators & EAs', 'مؤشرات وروبوتات']],
    ['broker', 'broker/', ['Broker & Börsen', 'Brokers & exchanges', 'الوسطاء والبورصات']],
    ['backtest', 'backtest/', ['Backtest', 'Backtest', 'الاختبار الرجعي']],
    ['propfirmen', 'propfirmen/', ['Prop-Firmen', 'Prop firms', 'شركات التمويل']]
  ];
  var LANGS = [['de', 'DE'], ['en', 'EN'], ['ar', 'AR']];
  var GHT = ['Mein GitHub-Profil: Code, alle Versionen, Downloads', 'My GitHub profile: code, all versions, downloads', 'ملفي على GitHub: الكود وكل الإصدارات والتنزيلات'];
  var MAN = ['📖 Handbuch', '📖 Manual', '📖 الدليل'], CLOSE = ['Schließen', 'Close', 'إغلاق'], LANGT = ['Sprache', 'Language', 'اللغة'];
  var getLang = function () {
    var q = new URLSearchParams(location.search).get('lang');
    if (q && q in L) return q;
    try { var s = sessionStorage.getItem('site_lang'); if (s && s in L) return s; } catch (e) { }
    try { var d = localStorage.getItem('fg9_deflang'); if (d && d in L) return d; } catch (e) { }
    return 'en';   // V22: neue Besucher sehen die Website auf Englisch
  };
  var lang = getLang();
  window.SITE_LANG = lang;
  window.siteSetLang = function (l, fromPage) {
    if (!(l in L)) return; lang = l; window.SITE_LANG = l;
    try { sessionStorage.setItem('site_lang', l); } catch (e) { }
    render(); if (document.getElementById('siteMan')?.classList.contains('open')) openMan();
    if (!fromPage) window.dispatchEvent(new CustomEvent('sitelang', { detail: l }));
  };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function render() {
    var nav = document.getElementById('siteNav');
    if (!nav) { nav = document.createElement('nav'); nav.className = 'apptabs'; nav.id = 'siteNav'; document.body.insertBefore(nav, document.body.firstChild); }
    var page = nav.getAttribute('data-page') || document.body.getAttribute('data-page') || '', i = L[lang];
    var off = location.protocol === 'file:';            // Einzeldatei: Links auf die Website
    var href = function (p) { return (off ? 'https://vrilyassluxion.github.io/' : base) + p; };
    var GHI = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" style="vertical-align:-2px;margin-right:5px"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';
    var tab = function (t) { if (t[3]) { if (t[0] === 'testv') return window.SITE_TEST ? '' : '<a class="navext navtestv" href="' + t[3] + '" target="_blank" rel="noopener">' + esc(t[2][i]) + ' ↗</a>'; return '<a class="navext" href="' + t[3] + '" target="_blank" rel="noopener" title="' + esc(GHT[i]) + '">' + GHI + esc(t[2][i]) + ' ↗</a>'; } return t[0] === page ? '<span class="on">' + esc(t[2][i]) + '</span>' : '<a href="' + href(t[1]) + '">' + esc(t[2][i]) + '</a>'; };
    var right = '';
    if (nav.getAttribute('data-nolang') == null) right += '<select class="navlangsel" title="' + esc(LANGT[i]) + '">' + LANGS.map(function (l) { return '<option value="' + l[0] + '"' + (l[0] === lang ? ' selected' : '') + '>' + l[1] + '</option>'; }).join('') + '</select>';
    if (nav.getAttribute('data-noman') == null && (window.siteManual || window.PAGE_MANUAL)) right += '<button type="button" class="navman">' + esc(MAN[i]) + '</button>';
    right += '<button type="button" class="navfarb" title="' + esc(['Farben', 'Colours', 'الألوان'][i]) + '">🎨</button>';   // 14.12.2026: Farbwahl
    if (window.SITE_TEST) right += '<a class="navtest" href="' + esc(window.SITE_TEST.live || '#') + '" title="Das ist die Testversion. Hier geht es zur Live-Seite.">' + esc(window.SITE_TEST.label) + ' · Live ↗</a>';
    nav.innerHTML = '<div class="navrow">' + MAIN.map(tab).join('') + (right ? '<span class="navright">' + right + '</span>' : '') + '</div>'
      + '<div class="navrow sub">' + MORE.map(tab).join('') + '</div>';
    nav.classList.add('sitenav');
  }
  // Handbuch-Fenster (für Seiten ohne eigenes): Inhalt aus window.PAGE_MANUAL in der gewählten Sprache
  function openMan() {
    if (window.siteManual) { window.siteManual(); return; }
    var M = window.PAGE_MANUAL || {}, html = M[lang] || M.de || '', w = document.getElementById('siteMan');
    if (!w) { w = document.createElement('div'); w.id = 'siteMan'; w.className = 'siteman'; document.body.appendChild(w);
      w.addEventListener('click', function (e) { if (e.target === w || e.target.closest('[data-manclose]')) w.classList.remove('open'); }); }
    w.innerHTML = '<div class="siteman-dlg" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') + '"><div class="siteman-body">' + html + '</div><div class="siteman-btns"><select class="navlangsel manlang" title="' + esc(LANGT[L[lang]]) + '">' + LANGS.map(function (l) { return '<option value="' + l[0] + '"' + (l[0] === lang ? ' selected' : '') + '>' + l[1] + '</option>'; }).join('') + '</select><button type="button" data-manclose="1">' + esc(CLOSE[L[lang]]) + '</button></div></div>';
    w.classList.add('open');
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#siteNav .navman')) openMan(); });
  document.addEventListener('change', function (e) { if (e.target.closest && e.target.closest('#siteNav .navlangsel')) window.siteSetLang(e.target.value); });
  // V22: Sprache auch direkt im Handbuch-Fenster umstellen (Handbuch wird in der neuen Sprache neu aufgebaut)
  document.addEventListener('change', function (e) { if (e.target.classList && e.target.classList.contains('manlang')) { window.siteSetLang(e.target.value); openMan(); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.getElementById('siteMan')?.classList.remove('open'); });
  try { var f = JSON.parse(localStorage.getItem('tt_optik') || '{}').frame; if (f) document.documentElement.style.setProperty('--frame', f); } catch (e) { }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
})();

/* 13.12.2026 – Eigene Bildlaufleiste: immer sichtbar, mit Pfeilen und Rand – in Firefox, Edge und Chrome gleich.
   Die normale Leiste des Browsers wird ausgeblendet (Firefox zeigt sonst nur eine dünne, verschwindende Leiste). */
(function () {
  if (window.__vsb) return; window.__vsb = 1;
  var V = { a: { w: 18, track: '#3a2344', edge: '3px solid #f6c453', thumb: '#f6c453', thumbB: '2px solid #160b1b', btn: '#9a5bb0', arrow: '#f6c453', r: 9 },
            b: { w: 22, track: '#24122d', edge: '3px solid #f6c453', thumb: 'linear-gradient(90deg,#ffd877,#f6c453 50%,#d9a32e)', thumbB: '2px solid #fff', btn: '#f6c453', arrow: '#160b1b', r: 6, grip: 1 },
            c: { w: 16, track: '#160b1b', edge: '2px solid #fff', thumb: 'linear-gradient(180deg,#b34fae,#f6c453)', thumbB: '1px solid #fff', btn: '#160b1b', arrow: '#fff', r: 8, glow: 1 },
            // 14.12.2026: Mischungen – Griff wie B, Lila nach Gold wie C
            d: { w: 20, track: '#3a2344', edge: '3px solid #f6c453', thumb: 'linear-gradient(180deg,#b34fae,#f6c453)', thumbB: '2px solid #fff', btn: '#9a5bb0', arrow: '#f6c453', r: 7, grip: 1, gripC: '#fff' },
            e: { w: 20, track: '#160b1b', edge: '2px solid #fff', thumb: 'linear-gradient(180deg,#b34fae,#f6c453)', thumbB: '2px solid #fff', btn: '#2a1633', arrow: '#fff', r: 7, grip: 1, gripC: '#fff', glow: 1 },
            f: { w: 22, track: '#24122d', edge: '3px solid #f6c453', thumb: 'linear-gradient(90deg,#b34fae,#e07fa0 50%,#f6c453)', thumbB: '2px solid #fff', btn: '#9a5bb0', arrow: '#f6c453', r: 6, grip: 1, gripC: '#160b1b' } };   // 14.12.2026: Pfeilknöpfe wie D
  // 14.12.2026: gewählt = F. g = F mit schwarzem Hintergrund (nur Vergleich). ?bl=x nur zum Ansehen anderer Varianten
  V.g = Object.assign({}, V.f, { track: '#000' }); V.h = Object.assign({}, V.f, { track: '#4a2a5a' });
  var k = (location.search.match(/[?&]bl=([a-h])/) || [])[1] || 'f', S = V[k] || V.f, W = S.w;
  function init() {
    var st = document.createElement('style');
    st.textContent = 'html{scrollbar-width:none!important;scrollbar-gutter:auto!important}html::-webkit-scrollbar{display:none!important;width:0!important}'
      + 'html.vsb-on body{margin-right:' + W + 'px!important}'
      + '#vsb{position:fixed;top:0;right:0;bottom:0;width:' + W + 'px;z-index:2147483000;display:none;flex-direction:column;background:var(--vsb-track,' + S.track + ');border-left:' + S.edge + ';box-sizing:border-box;user-select:none}'
      + 'html.vsb-on #vsb{display:flex}'
      + '#vsb .vb{flex:none;height:' + W + 'px;background:' + S.btn + ';display:flex;align-items:center;justify-content:center;cursor:pointer}'
      + '#vsb .vb:hover{filter:brightness(1.25)}#vsb .vb i{width:0;height:0;border-left:' + (W / 3.4) + 'px solid transparent;border-right:' + (W / 3.4) + 'px solid transparent}'
      + '#vsb .up i{border-bottom:' + (W / 2.6) + 'px solid ' + S.arrow + '}#vsb .dn i{border-top:' + (W / 2.6) + 'px solid ' + S.arrow + '}'
      + '#vsb .vt{flex:1;position:relative}'
      + '#vsb .vh{position:absolute;left:2px;right:2px;min-height:34px;background:' + S.thumb + ';border:' + S.thumbB + ';border-radius:' + S.r + 'px;cursor:grab;box-sizing:border-box' + (S.glow ? ';box-shadow:0 0 8px rgba(246,196,83,.7)' : '') + '}'
      + '#vsb .vh:hover{filter:brightness(1.1)}#vsb.drag .vh{cursor:grabbing}'
      + (S.grip ? '#vsb .vh:after{content:"";position:absolute;left:22%;right:22%;top:50%;height:14px;margin-top:-7px;background:repeating-linear-gradient(180deg,'+(S.gripC||'#160b1b')+' 0 2px,transparent 2px 6px)}' : '');
    document.head.appendChild(st);
    var b = document.createElement('div'); b.id = 'vsb'; b.setAttribute('aria-hidden', 'true');
    b.innerHTML = '<div class="vb up"><i></i></div><div class="vt"><div class="vh"></div></div><div class="vb dn"><i></i></div>';
    document.body.appendChild(b);
    var de = document.documentElement, t = b.querySelector('.vt'), h = b.querySelector('.vh');
    function upd() {
      var sh = de.scrollHeight, ch = de.clientHeight, on = sh > ch + 1;
      de.classList.toggle('vsb-on', on); if (!on) return;
      var th = t.clientHeight, hh = Math.max(34, th * ch / sh), y = (th - hh) * (window.scrollY / (sh - ch));
      h.style.height = hh + 'px'; h.style.top = y + 'px';
    }
    var rep;
    function hold(d) { window.scrollBy(0, d); clearInterval(rep); var n = 0; rep = setInterval(function () { if (++n > 4) window.scrollBy(0, d); }, 60); }
    function stop() { clearInterval(rep); }
    b.querySelector('.up').addEventListener('pointerdown', function (e) { e.preventDefault(); hold(-60); });
    b.querySelector('.dn').addEventListener('pointerdown', function (e) { e.preventDefault(); hold(60); });
    document.addEventListener('pointerup', stop); b.addEventListener('pointerleave', stop);
    t.addEventListener('pointerdown', function (e) {
      if (e.target === h) return; e.preventDefault();
      var r = h.getBoundingClientRect(); window.scrollBy({ top: (e.clientY < r.top ? -1 : 1) * de.clientHeight * 0.9, behavior: 'smooth' });
    });
    h.addEventListener('pointerdown', function (e) {
      e.preventDefault(); h.setPointerCapture(e.pointerId); b.classList.add('drag');
      var y0 = e.clientY, s0 = window.scrollY, k = (de.scrollHeight - de.clientHeight) / Math.max(1, t.clientHeight - h.offsetHeight);
      function mv(ev) { window.scrollTo(0, s0 + (ev.clientY - y0) * k); }
      function up() { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); b.classList.remove('drag'); }
      h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up);
    });
    window.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd);
    if (window.ResizeObserver) new ResizeObserver(upd).observe(document.body);
    setInterval(upd, 1500); upd();
  }
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();

/* 14.12.2026 – Farbwahl (🎨 in der Leiste): Seiten-Hintergrund und Hintergrund der Bildlaufleiste. Merkt sich der Browser (localStorage „site_farben“).
   Zum Ansehen ohne Speichern: ?farbe=dunkel|kontrast|lila&sbbg=dunkellila|schwarz|lila */
(function () {
  var BG = {
    dunkel: { '--bg': '#0c0610', '--panel': '#160b1b', '--panel2': '#1c0f24', '--line': '#2a1b33', '--line2': '#3a2747', '--muted': '#a397ae', '--track': '#2a1c33' },
    kontrast: { '--bg': '#180d20', '--panel': '#26142f', '--panel2': '#2d1838', '--line': '#3f294c', '--line2': '#5a3c6e', '--muted': '#c3b6ce', '--track': '#3a2747' },
    lila: { '--bg': '#231231', '--panel': '#331b46', '--panel2': '#3b2051', '--line': '#4f3165', '--line2': '#6e4a8a', '--muted': '#d0c2dc', '--track': '#4a3060' }
  };
  var SB = { dunkellila: '#24122d', schwarz: '#000', lila: '#4a2a5a' };
  var T = {
    title: ['Farben', 'Colours', 'الألوان'], bg: ['Hintergrund der Seite', 'Page background', 'خلفية الصفحة'], sb: ['Hintergrund der Bildlaufleiste', 'Scrollbar background', 'خلفية شريط التمرير'],
    dunkel: ['Dunkel', 'Dark', 'داكن'], kontrast: ['Mehr Kontrast', 'More contrast', 'تباين أعلى'], lila: ['Lila', 'Purple', 'بنفسجي'],
    dunkellila: ['Dunkellila', 'Dark purple', 'بنفسجي داكن'], schwarz: ['Schwarz', 'Black', 'أسود'], sblila: ['Kräftiger Lila', 'Strong purple', 'بنفسجي قوي'],
    own: ['Eigene Farben', 'Own colours', 'ألوان خاصة'], ownbg: ['Seite', 'Page', 'الصفحة'], ownsb: ['Bildlauf', 'Scrollbar', 'التمرير'],
    hell: ['Helligkeit der ganzen Seite', 'Brightness of the whole page', 'سطوع الصفحة كلها'], reset: ['Zurücksetzen', 'Reset', 'إعادة الضبط'],
    note: ['Gilt für alle Seiten, dein Browser merkt es sich.', 'Applies to all pages, saved in your browser.', 'ينطبق على كل الصفحات ويُحفظ في متصفحك.']
  };
  var de = document.documentElement, P = { bg: 'dunkel', sb: 'dunkellila' };
  var HX = /^#[0-9a-f]{6}$/i;
  try { var o = JSON.parse(localStorage.getItem('site_farben') || '{}'); if (o.bg in BG || HX.test(o.bg)) P.bg = o.bg; if (o.sb in SB || HX.test(o.sb)) P.sb = o.sb; if (o.hell >= 0) P.hell = +o.hell; } catch (e) { }
  // eigene Farbe: aus einer Grundfarbe die helleren Töne für Karten und Linien ableiten
  function mix(h, t) { var n = parseInt(h.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; var f = function (c) { return Math.round(c + (255 - c) * t); }; return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1); }
  function dark(h, t) { var n = parseInt(h.slice(1), 16), f = function (c) { return Math.round(c * (1 - t)); }; return '#' + ((1 << 24) + (f(n >> 16) << 16) + (f(n >> 8 & 255) << 8) + f(n & 255)).toString(16).slice(1); }
  function eigen(h) { return { '--bg': h, '--panel': mix(h, .06), '--panel2': mix(h, .09), '--line': mix(h, .16), '--line2': mix(h, .26), '--muted': '#cfc3da', '--track': mix(h, .2) }; }
  var u = new URLSearchParams(location.search), qb = u.get('farbe'), qs = u.get('sbbg');
  if (qb in BG) P.bg = qb; if (qs in SB) P.sb = qs;
  function apply() {
    Object.keys(BG.lila).concat(['--panel']).forEach(function (k) { de.style.removeProperty(k); });
    var t = HX.test(P.bg) ? eigen(P.bg) : BG[P.bg], hl = (P.hell || 0) / 100;
    // Helligkeit: alle Hintergrund-Töne heller (+) oder dunkler (−); Schrift bleibt
    if (P.bg !== 'dunkel' || hl) Object.keys(t).forEach(function (k) { de.style.setProperty(k, k === '--muted' || !hl ? t[k] : hl > 0 ? mix(t[k], hl) : dark(t[k], -hl)); });
    de.style.setProperty('--vsb-track', HX.test(P.sb) ? P.sb : SB[P.sb]);
    de.setAttribute('data-farbe', P.bg);
  }
  function save() { try { localStorage.setItem('site_farben', JSON.stringify(P)); } catch (e) { } apply(); paint(); }
  apply();
  var st = document.createElement('style');
  st.textContent = '.apptabs.sitenav .navfarb{background:#241530;border:2px solid #8f78a0;border-radius:9px;padding:3px 9px;font-size:15px;line-height:1.2;cursor:pointer}'
    + '.apptabs.sitenav .navfarb:hover{border-color:#f6c453}'
    + '#farbBox{position:fixed;z-index:2147483100;top:70px;right:40px;width:300px;background:#1c0f24;border:2px solid #f6c453;border-radius:14px;padding:14px 16px;box-shadow:0 10px 40px rgba(0,0,0,.6);color:#f4eef8;font:600 13px "Plus Jakarta Sans",system-ui,sans-serif;display:none}'
    + '#farbBox.open{display:block}#farbBox h4{margin:0 0 10px;color:#f6c453;font-size:15px;display:flex;justify-content:space-between}#farbBox h4 button{background:none;border:0;color:#fff;font-size:18px;cursor:pointer}'
    + '#farbBox .fl{margin:10px 0 6px;color:#cbb8d8;font-size:12px;text-transform:uppercase;letter-spacing:.05em}'
    + '#farbBox .fo{display:flex;gap:6px}#farbBox .fo button{flex:1;display:flex;flex-direction:column;align-items:center;gap:5px;background:#120916;border:2px solid #57396a;border-radius:10px;padding:7px 4px;color:#f4eef8;font:700 11.5px "Plus Jakarta Sans",system-ui,sans-serif;cursor:pointer}'
    + '#farbBox .fo button.on{border-color:#f6c453;box-shadow:0 0 0 1px #f6c453}#farbBox .fo i{width:38px;height:22px;border-radius:6px;border:2px solid #fff}'
    + '#farbBox .fc{display:flex;gap:10px}#farbBox .fc label{flex:1;display:flex;align-items:center;justify-content:space-between;gap:6px;background:#120916;border:2px solid #57396a;border-radius:10px;padding:5px 8px}'
    + '#farbBox input[type=color]{width:40px;height:26px;border:2px solid #fff;border-radius:6px;padding:0;background:none;cursor:pointer}'
    + '#farbBox .fr{width:100%;accent-color:#f6c453}#farbBox .fb{margin-top:10px}#farbBox .fb button{background:#241530;border:2px solid #8f78a0;color:#f4eef8;border-radius:9px;padding:5px 12px;font:700 12px "Plus Jakarta Sans",system-ui,sans-serif;cursor:pointer}'
    + '#farbBox small{display:block;margin-top:10px;color:#a397ae;font-weight:500}';
  document.head.appendChild(st);
  var box;
  function L() { return ({ de: 0, en: 1, ar: 2 })[window.SITE_LANG] || 0; }
  function paint() {
    if (!box) return; var i = L();
    var opt = function (grp, key, label, col) { return '<button type="button" data-g="' + grp + '" data-k="' + key + '" class="' + (P[grp] === key ? 'on' : '') + '"><i style="background:' + col + '"></i>' + T[label][i] + '</button>'; };
    box.innerHTML = '<h4>🎨 ' + T.title[i] + '<button type="button" data-x>×</button></h4>'
      + '<div class="fl">' + T.bg[i] + '</div><div class="fo">' + opt('bg', 'dunkel', 'dunkel', '#0c0610') + opt('bg', 'kontrast', 'kontrast', '#26142f') + opt('bg', 'lila', 'lila', '#331b46') + '</div>'
      + '<div class="fl">' + T.sb[i] + '</div><div class="fo">' + opt('sb', 'schwarz', 'schwarz', '#000') + opt('sb', 'dunkellila', 'dunkellila', '#24122d') + opt('sb', 'lila', 'sblila', '#4a2a5a') + '</div>'
      + '<div class="fl">' + T.own[i] + '</div><div class="fc"><label>' + T.ownbg[i] + ' <input type="color" data-c="bg" value="' + (HX.test(P.bg) ? P.bg : '#1a0f22') + '"></label>'
      + '<label>' + T.ownsb[i] + ' <input type="color" data-c="sb" value="' + (HX.test(P.sb) ? P.sb : '#24122d') + '"></label></div>'
      + '<div class="fl">' + T.hell[i] + ' <b id="farbHv">' + (P.hell > 0 ? '+' : '') + (P.hell || 0) + ' %</b></div><input type="range" class="fr" min="-30" max="40" step="1" value="' + (P.hell || 0) + '">'
      + '<div class="fb"><button type="button" data-reset>' + T.reset[i] + '</button></div>'
      + '<small>' + T.note[i] + '</small>';
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t) return;
    if (t.closest('#siteNav .navfarb')) {
      if (!box) { box = document.createElement('div'); box.id = 'farbBox'; document.body.appendChild(box); }
      var r = t.closest('.navfarb').getBoundingClientRect(); box.style.top = (r.bottom + 8) + 'px'; box.style.right = Math.max(10, innerWidth - r.right - 10) + 'px';
      paint(); box.classList.toggle('open'); return;
    }
    if (box && t.closest('#farbBox')) {
      var b = t.closest('button'); if (!b) return;
      if (b.hasAttribute('data-x')) { box.classList.remove('open'); return; }
      if (b.hasAttribute('data-reset')) { P = { bg: 'dunkel', sb: 'dunkellila', hell: 0 }; save(); return; }
      if (b.getAttribute('data-g')) { P[b.getAttribute('data-g')] = b.getAttribute('data-k'); save(); }
      return;
    }
    if (box && box.classList.contains('open')) box.classList.remove('open');
  });
  window.addEventListener('sitelang', paint);
  // Farbkästchen und Regler: sofort anzeigen, beim Loslassen speichern
  document.addEventListener('input', function (e) {
    var t = e.target; if (!box || !box.contains(t)) return;
    if (t.getAttribute('data-c')) { P[t.getAttribute('data-c')] = t.value; apply(); }
    if (t.classList.contains('fr')) { P.hell = +t.value; apply(); var v = document.getElementById('farbHv'); if (v) v.textContent = (P.hell > 0 ? '+' : '') + P.hell + ' %'; }
  });
  document.addEventListener('change', function (e) { if (box && box.contains(e.target) && (e.target.getAttribute('data-c') || e.target.classList.contains('fr'))) save(); });
})();
