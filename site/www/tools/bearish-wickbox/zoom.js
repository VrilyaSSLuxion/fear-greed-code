/* 14.12.2026: Bild-Zoom für die WickBox-Seiten.
   Klick auf ein Bild (img[data-big]) oder eine große Kontokurve (svg.ov) öffnet ein Fenster
   mit − / + Knöpfen, Schieberegler 25–400 %, „Einpassen“ und ✕.
   Verschieben: ziehen mit der Maus oder wischen; Strg + Mausrad zoomt; Esc schließt. */
(function () {
  var css = '#zb{position:fixed;inset:0;z-index:2000;background:rgba(5,2,8,.94);display:none;flex-direction:column}' +
    '#zb.on{display:flex}' +
    '#zb .zbar{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;padding:10px;background:#160b1b;border-bottom:2px solid #f6c453;font:800 14px "Plus Jakarta Sans",system-ui,sans-serif;color:#f4eef8}' +
    '#zb button{background:#241530;color:#f6c453;border:2px solid #8f78a0;border-radius:9px;min-width:42px;height:38px;padding:0 12px;font:800 20px "Plus Jakarta Sans",system-ui,sans-serif;cursor:pointer}' +
    '#zb button.t{font-size:14px}#zb button:hover{border-color:#f6c453}' +
    '#zb input[type=range]{width:min(260px,40vw);accent-color:#f6c453}' +
    '#zb .zp{min-width:56px;text-align:center;color:#f6c453}' +
    '#zb .zw{flex:1;overflow:auto;cursor:grab;touch-action:pan-x pan-y}#zb .zw.drag{cursor:grabbing}' +
    '#zb .zi{margin:auto;padding:16px;box-sizing:content-box;width:max-content}' +
    '#zb .zi>*{display:block;border:2px solid #fff;border-radius:10px;background:#1b1a18;max-width:none;max-height:none}' +
    'img[data-big],svg.ov{cursor:zoom-in}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var box = document.createElement('div'); box.id = 'zb';
  box.innerHTML = '<div class="zbar"><button data-z="-" title="kleiner">−</button>' +
    '<input type="range" min="25" max="400" step="5" value="100" aria-label="Zoom">' +
    '<button data-z="+" title="größer">+</button><span class="zp">100 %</span>' +
    '<button class="t" data-z="fit">Einpassen</button><button class="t" data-z="100">Originalgröße</button>' +
    '<button data-z="x" title="schließen (Esc)">✕</button></div><div class="zw"><div class="zi"></div></div>';
  function init() {
    document.body.appendChild(box);
    var old = document.getElementById('lb'); if (old) old.remove();   // alte Vergrößerung ersetzen
    document.querySelectorAll('img[data-big],svg.ov').forEach(function (el) {
      el.onclick = function (e) { e.preventDefault(); e.stopPropagation(); open(el); };
    });
  }
  var wrap = box.querySelector('.zw'), inner = box.querySelector('.zi'), rng = box.querySelector('input'), pct = box.querySelector('.zp');
  var el = null, w0 = 0, h0 = 0, fit = 1, z = 100;

  function open(src) {
    inner.innerHTML = '';
    if (src.tagName.toLowerCase() === 'img') {
      el = new Image(); el.src = src.currentSrc || src.src; el.alt = src.alt || '';
      w0 = src.naturalWidth || src.width; h0 = src.naturalHeight || src.height;
    } else {
      el = src.cloneNode(true);
      var vb = (src.getAttribute('viewBox') || '0 0 1000 250').split(/[\s,]+/).map(Number);
      w0 = vb[2]; h0 = vb[3];
      el.removeAttribute('class'); el.setAttribute('width', w0); el.setAttribute('height', h0);
    }
    inner.appendChild(el);
    box.classList.add('on'); document.documentElement.style.overflow = 'hidden';
    var aw = wrap.clientWidth - 40, ah = wrap.clientHeight - 40;
    fit = Math.min(aw / w0, ah / h0);
    if (src.tagName.toLowerCase() !== 'img') fit = aw / w0;   // Kurven: volle Breite
    set(100);
  }
  function set(v, cx, cy) {
    v = Math.max(25, Math.min(400, Math.round(v)));
    var ox = cx == null ? wrap.clientWidth / 2 : cx, oy = cy == null ? wrap.clientHeight / 2 : cy;
    var rx = (wrap.scrollLeft + ox) / Math.max(1, wrap.scrollWidth), ry = (wrap.scrollTop + oy) / Math.max(1, wrap.scrollHeight);
    z = v; rng.value = v; pct.textContent = v + ' %';
    var s = fit * v / 100;
    el.style.width = Math.round(w0 * s) + 'px'; el.style.height = Math.round(h0 * s) + 'px';
    wrap.scrollLeft = rx * wrap.scrollWidth - ox; wrap.scrollTop = ry * wrap.scrollHeight - oy;
  }
  function close() { box.classList.remove('on'); document.documentElement.style.overflow = ''; inner.innerHTML = ''; }

  box.querySelector('.zbar').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var k = b.getAttribute('data-z');
    if (k === '+') set(z + 25); else if (k === '-') set(z - 25);
    else if (k === 'fit') set(100);
    else if (k === '100') set(100 / fit);
    else if (k === 'x') close();
  });
  rng.addEventListener('input', function () { set(+rng.value); });
  wrap.addEventListener('wheel', function (e) {
    if (!e.ctrlKey) return; e.preventDefault();
    var r = wrap.getBoundingClientRect(); set(z * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  // Ziehen zum Verschieben (Maus); Klick auf den leeren Rand schließt
  var d = null;
  wrap.addEventListener('mousedown', function (e) { d = { x: e.clientX, y: e.clientY, l: wrap.scrollLeft, t: wrap.scrollTop, m: 0 }; wrap.classList.add('drag'); e.preventDefault(); });
  window.addEventListener('mousemove', function (e) { if (!d) return; d.m = Math.max(d.m, Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y)); wrap.scrollLeft = d.l - (e.clientX - d.x); wrap.scrollTop = d.t - (e.clientY - d.y); });
  window.addEventListener('mouseup', function (e) { if (!d) return; var klick = d.m < 4; d = null; wrap.classList.remove('drag'); if (klick && (e.target === wrap || e.target === inner)) close(); });
  document.addEventListener('keydown', function (e) {
    if (!box.classList.contains('on')) return;
    if (e.key === 'Escape') close(); else if (e.key === '+' || e.key === '=') set(z + 25); else if (e.key === '-') set(z - 25);
  });
  window.wbZoom = function (el) { if (!box.parentNode) document.body.appendChild(box); open(el); };   // für die Kurven-Grafik (Knopf „groß“)
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
