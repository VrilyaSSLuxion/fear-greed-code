// V21b: Handbuch der Heatmap-Seite (Knopf „📖 Handbuch“ oben in der Reiter-Leiste)
window.PAGE_MANUAL = {
  de: `<h2>Liquidation Heatmap – so funktioniert sie</h2>
<p>Die Seite schätzt, <b>wo Positionen liquidiert würden</b>: Steigt das Open Interest, werden neue Positionen angenommen (mit typischen Hebeln 5×–100×, Long/Short nach Käufer-Anteil). Erreicht der Kurs einen Liquidationspreis, verschwindet die Position. Helle Bänder = viele mögliche Liquidationen. Eine <b>Schätzung</b>, keine echten Daten der Börsen.</p>
<h3>Zeitraum und Kerzen</h3><ul><li>Oben rechts der <b>Zeitraum</b> (12 Std. … 1 Jahr), in der Leiste die <b>Kerzengröße</b> (5m … 1W). Bei langen Zeiträumen wechselt die Kerze automatisch auf eine größere.</li>
<li><b>Bis 30 Tage</b>: aus Minutenkerzen und dem 5-Minuten-Open-Interest von Binance (genau). <b>Länger (6 Monate, 1 Jahr)</b>: Stundenwerte, die das PC-Programm liefert (Binance-Kerzen + Open Interest von Bybit, an Binance angeglichen) – gröber.</li>
<li>Der Verlauf wird im Browser zwischengespeichert; beim nächsten Öffnen lädt nur das Neue.</li></ul>
<h3>Rechts und unten</h3><ul><li><b>Modell</b> = aktuelle Liquidations-Stufen je Preis; <b>Hyperliquid</b> = echte große Positionen dort (wenn eingeschaltet).</li>
<li><b>Volumenprofil</b> links: gehandeltes Volumen je Preis (Kauf/Verkauf), <b>POC</b> = meistes Volumen, <b>VAH/VAL</b> = Grenzen der Value Area (70 %). Farben, Linien und Deckkraft in den Einstellungen.</li>
<li><b>Bubbles</b> = große Trades, <b>Orderbuch-Wände</b> = große Aufträge im tiefen Orderbuch (Schwellen in Mio. $ einstellbar).</li>
<li><b>Ticker unten</b>: Longs/Shorts der letzten 24 Std. – bei Bitcoin vom PC-Programm (wie auf der Fear-&amp;-Greed-Seite).</li></ul>
<h3>Nächste Level und Signal (V27)</h3><ul><li>Die Karte rechts zeigt die nächsten Liquidations-Level über und unter dem Kurs. 🔔 setzt dort einen Alarm.</li><li><b>Signal:</b> Der Kurs holt das nächste Level und dreht um mindestens 1 % (Reaktion). Dann: Einstieg am Kurs, <b>Stop</b> hinter dem nächsten Level auf derselben Seite, <b>TP1 bis TP4</b> an den nächsten Leveln auf der anderen Seite.</li><li>Läuft der Kurs 1 % über das Level hinaus, gilt es als durchbrochen, dann gibt es kein Signal.</li><li>Zurückgerechnet (08.2020–12.2026) hatte das Signal <b>keinen Vorteil</b>. Nur zum Beobachten, keine Anlageberatung.</li><li>Auf dem PC laufen BTC-Preis-Alarme und Signale auch weiter, wenn die Seite zu ist (Telegram).</li><li><b>Abfrage-Adresse:</b> <code>/fear-greed/data/levels.json</code>, auf dem PC <code>/api/levels</code>.</li></ul>
<h3>Bedienung</h3><ul><li><b>Wie bei TradingView:</b> Mausrad = zoomen · ziehen = frei verschieben · links am Rand laden ältere Kerzen nach · Preisachse oder Zeitachse ziehen = strecken.</li>
<li><b>Doppelklick:</b> Preisachse = Auto · Zeitachse = ganze Ansicht · in den Chart = groß und zurück. Der Knopf <b>»</b> springt zum aktuellen Kurs.</li>
<li><b>Handy:</b> ein Finger verschiebt, zwei Finger zoomen, antippen zeigt das Fadenkreuz, lange drücken öffnet das Alarm-Menü.</li>
<li><b>Tasten:</b> Pfeile = verschieben/zoomen · Alt+A = Alarm am Fadenkreuz · Alt+R = zurücksetzen.</li>
<li><b>Preis-Alarm:</b> Rechtsklick in den Chart oder „+“ an der Preisachse, oder rechts den Preis eintippen. Nur ein Preis, ohne Stop-Loss und Take-Profit. In der Nähe einer Liquidations-Zone rastet der Preis ein (🧲). Linie ziehen = verschieben, ✕ = löschen.</li>
<li><b>Trade mit Stop-Loss und Take-Profit</b> (rechts): Auslöser (Preis, Zone, Liquidationswelle, große Order), Einstieg, Stop-Loss, bis 3 Ziele – danach verfolgt die Seite TP/SL und zeigt das Ergebnis in R. Nur solange die Seite offen ist; mit Telegram auch aufs Handy.</li>
<li><b>Andere Heatmaps</b>: Vergleich mit fremden Modellen (andere Modelle, andere Ergebnisse).</li></ul>
<p class="muted">Keine Anlageberatung.</p>`,
  en: `<h2>Liquidation Heatmap – how it works</h2>
<p>The page estimates <b>where positions would be liquidated</b>: when open interest rises, new positions are assumed (typical leverage 5×–100×, long/short by buyer share). When price reaches a liquidation price, the position disappears. Bright bands = many possible liquidations. An <b>estimate</b>, not real exchange data.</p>
<h3>Period and candles</h3><ul><li>Top right the <b>period</b> (12 h … 1 year), in the bar the <b>candle size</b> (5m … 1W). For long periods the candle switches to a larger one automatically.</li>
<li><b>Up to 30 days</b>: from 1-minute candles and Binance 5-minute open interest (precise). <b>Longer (6 months, 1 year)</b>: hourly values delivered by the PC program (Binance candles + Bybit open interest scaled to Binance) – coarser.</li>
<li>History is cached in the browser; next time only new data is loaded.</li></ul>
<h3>Right side and bottom</h3><ul><li><b>Model</b> = current liquidation levels by price; <b>Hyperliquid</b> = real large positions there (when enabled).</li>
<li><b>Volume profile</b> on the left: traded volume by price (buy/sell), <b>POC</b> = most volume, <b>VAH/VAL</b> = value area bounds (70 %). Colours, lines and opacity in the settings.</li>
<li><b>Bubbles</b> = large trades, <b>order book walls</b> = large orders in the deep order book (thresholds in M $).</li>
<li><b>Ticker at the bottom</b>: longs/shorts of the last 24 h – for Bitcoin from the PC program (as on the Fear &amp; Greed page).</li></ul>
<h3>Next levels and signal (V27)</h3><ul><li>The card on the right shows the next liquidation levels above and below price. 🔔 sets an alert there.</li><li><b>Signal:</b> price takes the next level and turns by at least 1 % (reaction). Then: entry at price, <b>stop</b> behind the next level on the same side, <b>TP1 to TP4</b> at the next levels on the other side.</li><li>If price runs 1 % beyond the level, it counts as broken and there is no signal.</li><li>Backtest 08.2020–12.2026: <b>no edge</b>. For observation only, not financial advice.</li><li>On the PC, BTC price alerts and signals keep running when the page is closed (Telegram).</li><li><b>Query address:</b> <code>/fear-greed/data/levels.json</code>, on the PC <code>/api/levels</code>.</li></ul>
<h3>Usage</h3><ul><li><b>Like TradingView:</b> wheel = zoom · drag = move freely · older candles load at the left edge · drag the price or time axis = stretch.</li>
<li><b>Double-click:</b> price axis = auto · time axis = full view · chart = large and back. The <b>»</b> button jumps to the current price.</li>
<li><b>Phone:</b> one finger moves, two fingers zoom, tap shows the crosshair, long press opens the alert menu.</li>
<li><b>Keys:</b> arrows = move/zoom · Alt+A = alert at the crosshair · Alt+R = reset.</li>
<li><b>Price alert:</b> right-click in the chart or “+” at the price axis, or type the price on the right. Just one price, no stop loss or take profit. Near a liquidation zone the price snaps (🧲). Drag the line = move, ✕ = delete.</li>
<li><b>Trade with stop loss and take profit</b> (right): trigger (price, zone, liquidation wave, large order), entry, stop loss, up to 3 targets – the page then tracks TP/SL and shows the result in R. Only while the page is open; with Telegram also on your phone.</li>
<li><b>Other heatmaps</b>: compare with third-party models (different models, different results).</li></ul>
<p class="muted">Not investment advice.</p>`,
  ar: `<h2>خريطة التصفيات – كيف تعمل</h2>
<p>تقدّر الصفحة <b>أين ستُصفّى المراكز</b>: عندما ترتفع الفائدة المفتوحة تُفترض مراكز جديدة (برافعة 5×–100×، شراء/بيع حسب حصة المشترين). عندما يصل السعر إلى سعر التصفية يختفي المركز. الأشرطة الفاتحة = تصفيات محتملة كثيرة. <b>تقدير</b> وليس بيانات حقيقية من البورصات.</p>
<h3>الفترة والشموع</h3><ul><li>أعلى اليمين <b>الفترة</b> (12 ساعة … سنة)، وفي الشريط <b>حجم الشمعة</b>. في الفترات الطويلة تتغير الشمعة تلقائياً إلى أكبر.</li>
<li><b>حتى 30 يوماً</b>: من شموع الدقيقة والفائدة المفتوحة لـ Binance (دقيق). <b>أطول (6 أشهر، سنة)</b>: قيم بالساعة يوفرها برنامج الحاسوب – أقل دقة.</li>
<li>يُحفظ السجل في المتصفح؛ في المرة التالية يُحمّل الجديد فقط.</li></ul>
<h3>اليمين والأسفل</h3><ul><li><b>النموذج</b> = مستويات التصفية الحالية حسب السعر؛ <b>Hyperliquid</b> = مراكز كبيرة حقيقية هناك.</li>
<li><b>ملف الحجم</b> يساراً: الحجم المتداول حسب السعر، <b>POC</b> = أكبر حجم، <b>VAH/VAL</b> = حدود منطقة القيمة (70 %).</li>
<li><b>الفقاعات</b> = صفقات كبيرة، <b>جدران الأوامر</b> = أوامر كبيرة في دفتر الأوامر العميق.</li>
<li><b>الشريط بالأسفل</b>: الشراء/البيع لآخر 24 ساعة – لبيتكوين من برنامج الحاسوب.</li></ul>
<h3>المستويات التالية والإشارة (V27)</h3><ul><li>البطاقة على اليمين تعرض أقرب مستويات التصفية فوق السعر وتحته. 🔔 يضع تنبيهاً هناك.</li><li><b>الإشارة:</b> يلمس السعر المستوى التالي ثم ينعكس 1 % على الأقل. الوقف خلف المستوى التالي في نفس الجهة، والأهداف TP1 إلى TP4 عند المستويات في الجهة الأخرى.</li><li>الاختبار الرجعي لم يُظهر أفضلية. ليست نصيحة استثمارية.</li></ul>
<h3>الاستخدام</h3><ul><li><b>مثل TradingView:</b> العجلة = تكبير · السحب = تحريك حر · سحب محور السعر أو الزمن = تمديد · نقر مزدوج: محور السعر = تلقائي، الرسم = تكبير ورجوع.</li>
<li><b>تنبيه سعر:</b> نقر أيمن في الرسم أو «+» عند محور السعر أو اكتب السعر يميناً. سعر واحد فقط بلا وقف أو هدف. الهاتف: ضغط مطوّل.</li>
<li><b>التنبيهات</b>: المحفّز والدخول ووقف الخسارة وحتى 3 أهداف – فقط والصفحة مفتوحة؛ مع تيليغرام على الهاتف أيضاً.</li></ul>
<p class="muted">ليست نصيحة استثمارية.</p>`
};
