"use strict";
// V27: Bedienung des Charts wie bei TradingView (Maus, Trackpad, Finger, Tastatur) und einfache Preis-Alarme direkt im Chart.
// Mausrad = Zeit zoomen am Mauszeiger · seitlich scrollen oder Umschalt+Rad = verschieben · ziehen = frei verschieben · Preis-/Zeitachse ziehen = strecken
// Doppelklick: Preisachse = Auto, Zeitachse = ganze Ansicht, Chart = groß/zurück · Rechtsklick, „+“ an der Preisachse oder langes Drücken = Alarm-Menü

const GX = { drag: null, kin: 0, long: 0, lastTap: null, touchAt: 0, more: false, end: {} };
const gxN = () => S.data.candles.t.length;
const gxZone = (x, y) => { const r = plotRect(); return x >= r.w + PROF_W ? "yaxis" : y >= r.h ? "xaxis" : "plot"; };
function gxAuto(on) { S.autoY = on; $("autoBtn").classList.toggle("on", on); if (on && S.data) autoFitY(); }
// Zeitfenster setzen: mindestens 6 Kerzen breit, und es bleiben immer ein paar Kerzen im Bild
function gxWindow(x0, x1) {
  const n = gxN(); let w = x1 - x0; const mid = (x0 + x1) / 2, w2 = Math.max(6, Math.min(Math.max(60, n * 2), w)); if (w2 !== w) { x0 = mid - w2 / 2; x1 = mid + w2 / 2; w = w2; }
  const keep = Math.min(3, n - 1); if (x1 < keep) { x1 = keep; x0 = x1 - w; } if (x0 > n - 1 - keep) { x0 = n - 1 - keep; x1 = x0 + w; }
  S.view.x0 = x0; S.view.x1 = x1; S.follow = x1 >= n - 1; if (S.autoY) autoFitY(); gxLatestBtn();
}
function gxPrice(p0, p1) { const p = S.data.price, sp = p1 - p0; if (!(sp > p * 0.0004) || sp > p * 12) return; S.view.p0 = p0; S.view.p1 = p1; }
function gxZoomX(f, mx) { const n = gxN(), i = iOf(mx), w = S.view.x1 - S.view.x0; if ((f < 1 && w <= 6) || (f > 1 && w >= Math.max(60, n * 2))) return; gxWindow(i - (i - S.view.x0) * f, i + (S.view.x1 - i) * f); }
function gxPan(dx, dy) { const r = plotRect(), w = S.view.x1 - S.view.x0, sx = dx / r.w * w; gxWindow(S.view.x0 - sx, S.view.x1 - sx); if (!S.autoY && dy) { const sy = dy / r.h * (S.view.p1 - S.view.p0); gxPrice(S.view.p0 + sy, S.view.p1 + sy); } }
function gxDone() { gxMore(); reloadSoon(); draw(); }
function gxReset() { gxAuto(true); fitView(true); gxLatestBtn(); gxDone(); }
function gxLatest() { const w = S.view.x1 - S.view.x0, n = gxN(); gxWindow(n - 1 + w * 0.12 - w, n - 1 + w * 0.12); gxDone(); }
function gxLatestBtn() { const b = $("toLast"); if (b && S.data) b.hidden = S.view.x1 >= gxN() - 1; }

// Links am Rand angekommen → ältere Kerzen nachladen (die Ansicht bleibt stehen, siehe loadChart)
async function gxMore() {
  const d = S.data; if (!d || GX.more || S.view.x0 > 5) return; const max = S.tf * 3000, k = S.coin + S.tf; if (S.range >= max || GX.end[k]) return;
  GX.more = true; const first = d.candles.t[0], old = S.range; S.range = Math.min(max, Math.max(old * 2, S.tf * 300)); gxRangeBtn();
  try { await loadChart(); if (S.data && S.data !== d && S.data.candles.t[0] >= first) GX.end[k] = true; } finally { GX.more = false; }
}
function gxRangeBtn() { document.querySelectorAll("#rangeSeg button").forEach((b) => b.classList.toggle("on", +b.dataset.range === S.range)); }

// ---------------------------------------------------------------- Preis-Alarme im Chart
// Magnet: liegt eine Liquidations-Zone, Hyperliquid-Stufe oder POC/VAH/VAL höchstens 7 Pixel entfernt, zählt genau deren Preis
function gxSnap(y) {
  let best = null; const add = (yy, p, n) => { const q = Math.abs(yy - y); if (q <= 7 && (!best || q < best.q)) best = { q, p, n }; };
  for (const h of HIT) { if (h.k === "lvl" && (h.L.kind === "zone" || h.L.kind === "hl")) add(h.y, h.L.p, h.L.kind === "zone" ? TL("Liquidations-Zone", "liquidation zone", "منطقة تصفية") : "Hyperliquid");
    if (h.k === "vp") for (const [v, n] of [[h.poc, "POC"], [h.vah, "VAH"], [h.val, "VAL"]]) if (v) add(v.y, v.p, n); }
  return best ? { p: best.p, n: best.n } : { p: pOf(y), n: "" };
}
const gxRound = (p) => +p.toFixed(p >= 1000 ? 0 : p >= 1 ? 2 : 5);
async function addPriceAlarm(p, repeat) {
  if (!(p > 0)) { $("alertErr2").textContent = TL("Bitte einen Preis eingeben.", "Please enter a price.", "أدخل سعراً."); return; }
  $("alertErr2").textContent = ""; beepReady();
  if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
  try { await api("/api/alerts", { method: "POST", body: JSON.stringify({ simple: true, coin: S.coin, trigger: { type: "price", op: "cross", value: gxRound(p) }, repeat: !!repeat }) }); await loadAlerts(); }
  catch (e) { $("alertErr2").textContent = e.message; }
}
const gxAlarmAt = (x, y) => HIT.find((h) => h.k === "al" && Math.abs(h.y - y) <= 6 && x <= plotRect().w + PROF_W + AXIS_W);
let gxMenu = null;
function gxOpenMenu(cx, cy, y) {
  const s = gxSnap(y), p = gxRound(s.p), hit = gxAlarmAt(0, y);
  gxMenu.innerHTML = `<b>${fmtPrice(p)} $${s.n ? " · 🧲 " + s.n : ""}</b>`
    + (hit ? `<button data-a="del">🗑 ${TL("Diesen Alarm löschen", "Delete this alert", "حذف هذا التنبيه")}</button>` : "")
    + `<button data-a="alarm" class="main">🔔 ${TL("Alarm bei", "Alert at", "تنبيه عند")} ${fmtPrice(p)} $</button>`
    + `<button data-a="buy">🟢 ${TL("Kauf mit Stop und Ziel …", "Buy with stop and target …", "شراء مع وقف وهدف …")}</button><button data-a="sell">🔴 ${TL("Verkauf mit Stop und Ziel …", "Sell with stop and target …", "بيع مع وقف وهدف …")}</button>`
    + `<button data-a="reset">↺ ${TL("Ansicht zurücksetzen", "Reset view", "إعادة ضبط العرض")}</button>`;
  gxMenu.style.left = Math.max(6, Math.min(cx, innerWidth - 270)) + "px"; gxMenu.style.top = Math.max(6, Math.min(cy, innerHeight - 220)) + "px"; gxMenu.classList.add("open");
  gxMenu.onclick = (ev) => { const b = ev.target.closest("[data-a]"); if (!b) return; ev.stopPropagation(); gxMenu.classList.remove("open"); const a = b.dataset.a;
    if (a === "alarm") addPriceAlarm(p); else if (a === "reset") gxReset(); else if (a === "del") { Alerts.remove(hit.a.id); loadAlerts(); } else { if (document.body.classList.contains("chartmax")) gxMax(false); openAlertAt(a, p); } };
}

// V29: nächsten Klick nach dem Doppeltippen schlucken
function gxEatClick() { const f = (e) => { e.preventDefault(); e.stopPropagation(); }; window.addEventListener("click", f, { capture: true, once: true }); setTimeout(() => window.removeEventListener("click", f, true), 450); }
function gxMax(on) { const c = document.querySelector(".chart-card"), v = on == null ? !c.classList.contains("max") : on; c.classList.toggle("max", v); document.body.classList.toggle("chartmax", v); $("maxBtn").classList.toggle("on", v); size(); if (S.data && S.autoY) autoFitY(); draw(); }

function setupGestures() {
  const pos = (e) => { const rc = cv.getBoundingClientRect(); return { x: e.clientX - rc.left, y: e.clientY - rc.top }; };
  const pts = new Map(); let pinch = null;
  gxMenu = document.createElement("div"); gxMenu.className = "hmctx"; document.body.appendChild(gxMenu);
  document.addEventListener("pointerdown", (e) => { if (!gxMenu.contains(e.target)) gxMenu.classList.remove("open"); }, true);
  cv.style.touchAction = "none"; cv.tabIndex = 0; cv.style.outline = "none";
  const stopKin = () => { cancelAnimationFrame(GX.kin); GX.kin = 0; };
  const cursor = (m) => { const z = gxZone(m.x, m.y); cv.style.cursor = HIT.some((h) => (h.k === "alx" || h.k === "plus") && m.x >= h.x0 && m.x <= h.x1 && m.y >= h.y0 && m.y <= h.y1) ? "pointer" : z !== "xaxis" && gxAlarmAt(m.x, m.y) ? "ns-resize" : z === "yaxis" ? "ns-resize" : z === "xaxis" ? "ew-resize" : "crosshair"; };
  const startDrag = (m, touch) => { GX.drag = { zone: gxZone(m.x, m.y), x: m.x, y: m.y, sx: m.x, sy: m.y, moved: false, touch, tr: [] }; };

  cv.addEventListener("pointerdown", (e) => {
    if (!S.data || (e.pointerType === "mouse" && e.button !== 0)) return; stopKin(); cv.focus({ preventScroll: true }); const m = pos(e), touch = e.pointerType !== "mouse";
    if (touch) GX.touchAt = Date.now();
    try { cv.setPointerCapture(e.pointerId); } catch (x) {} pts.set(e.pointerId, m);
    if (pts.size === 2) { clearTimeout(GX.long); const [a, b] = [...pts.values()]; GX.drag = null; S.dragging = true; pinch = { x0: Math.abs(a.x - b.x), y0: Math.abs(a.y - b.y), dx: Math.abs(a.x - b.x), dy: Math.abs(a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), dir: "" }; return; }
    if (pts.size > 2) return;
    const btn = HIT.find((h) => (h.k === "alx" || h.k === "plus") && m.x >= h.x0 - (touch ? 6 : 0) && m.x <= h.x1 + (touch ? 6 : 0) && m.y >= h.y0 - (touch ? 6 : 0) && m.y <= h.y1 + (touch ? 6 : 0));
    if (btn) { pts.delete(e.pointerId); if (btn.k === "alx") { Alerts.remove(btn.a.id); loadAlerts(); } else gxOpenMenu(e.clientX - 280, e.clientY + 8, btn.y); return; }
    startDrag(m, touch); const al = GX.drag.zone !== "xaxis" && gxAlarmAt(m.x, m.y); if (al && al.a.simple && al.a.status === "armed") { GX.drag.zone = "alarm"; GX.drag.al = al.a; }
    if (touch && GX.drag.zone === "plot") { clearTimeout(GX.long); GX.long = setTimeout(() => { if (GX.drag && !GX.drag.moved && pts.size === 1) { GX.drag = null; S.mouse = m; draw(); if (navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(15); gxOpenMenu(e.clientX - 120, e.clientY + 14, m.y); } }, 480); }
    if (!touch) { S.mouse = m; if (GX.drag.zone === "plot") cv.style.cursor = "grabbing"; }
  });
  cv.addEventListener("pointermove", (e) => {
    if (!S.data) return; const m = pos(e), touch = e.pointerType !== "mouse"; if (pts.has(e.pointerId)) pts.set(e.pointerId, m);
    if (pinch && pts.size >= 2) { // zwei Finger: zusammenziehen/auseinanderziehen und dabei verschieben
      const [a, b] = [...pts.values()], dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      if (!pinch.dir && Math.abs(dx - pinch.x0) + Math.abs(dy - pinch.y0) > 12) pinch.dir = Math.abs(dy - pinch.y0) > Math.abs(dx - pinch.x0) * 1.6 ? "y" : "x";
      gxPan(cx - pinch.cx, S.autoY ? 0 : cy - pinch.cy);
      if (pinch.dir === "x") gxZoomX(Math.max(0.7, Math.min(1.43, Math.max(24, pinch.dx) / Math.max(24, dx))), cx);
      else if (pinch.dir === "y") { if (S.autoY) gxAuto(false); const f = Math.max(0.7, Math.min(1.43, Math.max(24, pinch.dy) / Math.max(24, dy))), p = pOf(cy); gxPrice(p - (p - S.view.p0) * f, p + (S.view.p1 - p) * f); }
      Object.assign(pinch, { dx, dy, cx, cy }); draw(); return; }
    const D = GX.drag; if (!D) { if (!touch) { S.mouse = m; cursor(m); draw(); } return; }
    if (!D.moved) { if (Math.abs(m.x - D.sx) + Math.abs(m.y - D.sy) < (touch ? 8 : 4)) return; D.moved = true; clearTimeout(GX.long); D.x = m.x; D.y = m.y; S.dragging = D.zone !== "alarm"; S.mouse = touch ? null : m; }
    const dx = m.x - D.x, dy = m.y - D.y; D.x = m.x; D.y = m.y; if (!touch) S.mouse = m;
    if (D.zone === "alarm") { const s = gxSnap(m.y); D.al.trigger.value = gxRound(s.p); S.mouse = m; }
    else if (D.zone === "yaxis") { if (S.autoY) gxAuto(false); const f = Math.exp(dy * 0.006), mid = (S.view.p0 + S.view.p1) / 2, half = (S.view.p1 - S.view.p0) / 2 * f; gxPrice(mid - half, mid + half); }
    else if (D.zone === "xaxis") { const w = (S.view.x1 - S.view.x0) * Math.exp(-dx * 0.005); if (w >= 6) gxWindow(S.view.x1 - w, S.view.x1); }
    else {
      if (S.autoY && Math.abs(m.y - D.sy) > 14 && Math.abs(m.y - D.sy) > Math.abs(m.x - D.sx) * 0.35) gxAuto(false); // deutlich nach oben/unten gezogen → frei verschieben
      gxPan(dx, S.autoY ? 0 : dy); const now = performance.now(); D.tr.push([now, dx, dy]); while (D.tr.length && now - D.tr[0][0] > 90) D.tr.shift(); }
    draw();
  });
  const up = (e) => {
    const had = pts.delete(e.pointerId), touch = e.pointerType !== "mouse"; clearTimeout(GX.long); if (touch) GX.touchAt = Date.now(); if (!had) return;
    if (pinch) { if (pts.size < 2) { pinch = null; const q = [...pts.values()][0]; if (q) { startDrag(q, true); GX.drag.moved = true; } else { S.dragging = false; gxDone(); } } return; }
    const D = GX.drag; GX.drag = null; S.dragging = false; if (!D) return; cv.style.cursor = "crosshair";
    if (D.zone === "alarm") { if (D.moved) { Alerts.move(D.al.id, D.al.trigger.value); loadAlerts(); } else if (S.mouse) draw(); return; }
    if (!D.moved && e.type === "pointerup") {
      if (D.zone === "plot" && S.activeInput) { const v = gxSnap(D.sy).p; S.activeInput.value = String(gxRound(v)).replace(".", ","); S.activeInput.dispatchEvent(new Event("input")); S.activeInput.focus(); return; }
      if (touch) { const t = Date.now(), L = GX.lastTap; if (L && t - L.t < 320 && Math.hypot(L.x - D.sx, L.y - D.sy) < 30) { GX.lastTap = null; gxEatClick(); dbl(D.sx, D.sy); return; } GX.lastTap = { t, x: D.sx, y: D.sy }; S.mouse = S.mouse || D.zone !== "plot" ? null : { x: D.sx, y: D.sy }; draw(); }
      return; }
    // Schwung nach dem Loslassen (nur Finger)
    if (touch && D.zone === "plot" && D.tr.length > 2) { const T = D.tr, dt = Math.max(16, T[T.length - 1][0] - T[0][0]); let vx = T.reduce((s, q) => s + q[1], 0) / dt, vy = T.reduce((s, q) => s + q[2], 0) / dt, last = performance.now();
      if (performance.now() - T[T.length - 1][0] < 60 && Math.hypot(vx, vy) > 0.25) { const step = (t) => { const q = Math.min(40, t - last); last = t; gxPan(vx * q, S.autoY ? 0 : vy * q); draw(); const f = Math.exp(-q * 0.0042); vx *= f; vy *= f; if (Math.hypot(vx, vy) > 0.03) GX.kin = requestAnimationFrame(step); else { GX.kin = 0; gxDone(); } }; GX.kin = requestAnimationFrame(step); return; } }
    gxDone();
  };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !GX.drag) { S.mouse = null; draw(); } });

  // Mausrad / Trackpad
  cv.addEventListener("wheel", (e) => {
    e.preventDefault(); if (!S.data) return; stopKin(); const m = pos(e), k = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1, z = gxZone(m.x, m.y); let dx = e.deltaX * k, dy = e.deltaY * k; if (e.shiftKey && !dx) { dx = dy; dy = 0; }
    if (Math.abs(dx) > Math.abs(dy)) gxPan(-dx * 0.8, 0);
    else { const f = Math.exp(Math.max(-150, Math.min(150, dy)) * (e.ctrlKey && Math.abs(dy) < 50 ? 0.01 : 0.0013));
      if (z === "yaxis") { if (S.autoY) gxAuto(false); const p = (S.view.p0 + S.view.p1) / 2; gxPrice(p - (p - S.view.p0) * f, p + (S.view.p1 - p) * f); }
      else gxZoomX(f, z === "xaxis" ? plotRect().w : Math.min(m.x, plotRect().w)); }
    S.mouse = m; gxDone();
  }, { passive: false });

  const dbl = (x, y) => { const z = gxZone(x, y); if (z === "yaxis") { gxAuto(true); gxDone(); } else if (z === "xaxis") gxReset(); else gxMax(); };
  cv.addEventListener("dblclick", (e) => { if (Date.now() - GX.touchAt < 700) return; const m = pos(e); if (gxAlarmAt(m.x, m.y)) return; dbl(m.x, m.y); });
  cv.addEventListener("contextmenu", (e) => { e.preventDefault(); if (!S.data || Date.now() - GX.touchAt < 900) return; const m = pos(e); if (m.y > plotRect().h) return; S.mouse = m; gxOpenMenu(e.clientX, e.clientY, m.y); });

  // Tastatur wie TradingView
  document.addEventListener("keydown", (e) => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || "") || !S.data) return; const w = S.view.x1 - S.view.x0, px = plotRect().w / w, big = e.ctrlKey || e.metaKey ? 10 : 1; let ok = true;
    if (e.altKey && e.code === "KeyR") gxReset(); else if (e.altKey && e.code === "KeyA") { if (S.mouse && S.mouse.y < plotRect().h) addPriceAlarm(gxSnap(S.mouse.y).p); else $("paIn").focus(); }
    else if (e.altKey) ok = false; else if (e.key === "ArrowLeft") { gxPan(px * big, 0); gxDone(); } else if (e.key === "ArrowRight") { gxPan(-px * big, 0); gxDone(); }
    else if (document.activeElement === cv && (e.key === "ArrowUp" || (e.key === "+" && !e.ctrlKey))) { gxZoomX(0.85, plotRect().w); gxDone(); } else if (document.activeElement === cv && (e.key === "ArrowDown" || (e.key === "-" && !e.ctrlKey))) { gxZoomX(1.18, plotRect().w); gxDone(); }
    else if (e.key === "Escape") { gxMenu.classList.remove("open"); if (document.body.classList.contains("chartmax")) gxMax(false); } else ok = false;
    if (ok) e.preventDefault(); });
  $("maxBtn").onclick = () => gxMax(); $("toLast").onclick = gxLatest;
  new ResizeObserver(() => { size(); if (S.data && S.autoY) autoFitY(); draw(); }).observe($("wrap"));
}

// Einfacher Alarm rechts: Preis eintippen (oder Feld anklicken und in den Chart klicken), fertig
function setupPriceAlarm() {
  const inp = $("paIn"), go = async () => { const v = numLoose(inp.value); await addPriceAlarm(v, $("paRep").checked); if (v > 0) { inp.value = ""; S.activeInput = null; } };
  inp.addEventListener("focus", () => { S.activeInput = inp; }); inp.addEventListener("blur", () => setTimeout(() => { if (S.activeInput === inp && document.activeElement !== inp && document.activeElement !== cv) S.activeInput = null; }, 400));
  inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); go(); } }); $("paAdd").onclick = go;
  $("zones").addEventListener("click", (e) => { const b = e.target.closest("[data-zal]"); if (b) addPriceAlarm(+b.dataset.zal); });
  $("alertList").addEventListener("click", (e) => { const b = e.target.closest("[data-rearm]"); if (b) { Alerts.rearm(b.dataset.rearm); loadAlerts(); } });
}
// Ton beim Auslösen (zwei kurze Töne); der Browser erlaubt Ton erst nach einem Klick auf der Seite
let GXA = null; function beepReady() { try { GXA = GXA || new (window.AudioContext || window.webkitAudioContext)(); if (GXA.state === "suspended") GXA.resume(); } catch (e) {} }
document.addEventListener("pointerdown", beepReady, { once: true });
function beep() { if (!GXA) return; try { [[0, 880], [0.18, 1175], [0.5, 880], [0.68, 1175]].forEach(([t, f]) => { const o = GXA.createOscillator(), g = GXA.createGain(), a = GXA.currentTime + t; o.frequency.value = f; g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(0.25, a + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, a + 0.16); o.connect(g).connect(GXA.destination); o.start(a); o.stop(a + 0.18); }); } catch (e) {} }
