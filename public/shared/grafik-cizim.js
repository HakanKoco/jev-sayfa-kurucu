/* Jev Sayfa Kurucu — grafik çizimi. Sayfadaki her <canvas data-grafik="…"> için bir Chart.js (MIT) grafiği kurar.
   Grafik türlerinin ayarları HyperUI (MIT) grafik kartı örneklerinden uyarlandı. Renkler ve yazı tipi sayfanın
   tasarım yönünden (CSS değişkenleri) okunur; veriler kullanıcının yazdığı sayılardır. Bu dosya sayfaya gömülür. */
(function () {
  "use strict";
  if (typeof window === "undefined" || !window.Chart) return;
  var css = getComputedStyle(document.body);
  var v = function (ad, yedek) { var x = css.getPropertyValue(ad).trim(); return x || yedek; };
  var MARKA = v("--y-marka", "#4f46e5");
  var METIN = v("--y-soluk", "#4b5563");
  var CIZGI = v("--y-cizgi", "#e5e7eb");
  var ZEMIN = v("--y-zemin", "#ffffff");
  var FONT = css.fontFamily || "system-ui, sans-serif";

  function rgb(hex) {
    var h = String(hex).replace("#", "");
    if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
    var n = parseInt(h.slice(0, 6), 16);
    return isNaN(n) ? [79, 70, 229] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(hex, a) { var c = rgb(hex); return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }
  // Marka renginden açıklığı değişen bir dizi (pasta, halka ve kutupsal dilimler için)
  function tonlar(n) {
    var c = rgb(MARKA), z = rgb(ZEMIN), out = [];
    for (var i = 0; i < n; i++) {
      var t = n === 1 ? 0 : (i / (n - 1)) * 0.72;
      out.push("rgb(" + c.map(function (x, k) { return Math.round(x + (z[k] - x) * t); }).join(",") + ")");
    }
    return out;
  }
  var IKINCI = rgba(METIN, 0.85);

  Chart.defaults.font.family = FONT;
  Chart.defaults.color = METIN;

  function bicim(birim) {
    return function (deger) {
      var s = Number(deger).toLocaleString("tr-TR", { maximumFractionDigits: 2 });
      return birim ? (birim === "%" ? "%" + s : birim === "TL" || birim === "₺" ? s + " TL" : s + " " + birim) : s;
    };
  }

  function kur(tuval) {
    var g;
    try { g = JSON.parse(tuval.getAttribute("data-grafik")); } catch (e) { return; }
    var f = bicim(g.birim);
    var s1 = g.seriler[0] || { ad: "", degerler: [] };
    var s2 = g.seriler[1];
    var tip = { callbacks: { label: function (o) { return (o.dataset.label ? o.dataset.label + ": " : "") + f(o.raw); } } };
    var eksen = {
      x: { grid: { display: false }, ticks: { color: METIN } },
      y: { beginAtZero: true, grid: { color: CIZGI }, ticks: { color: METIN, callback: f } },
    };
    var cfg;
    if (g.tur === "line") {
      var ctx = tuval.getContext("2d");
      var dolgu = ctx.createLinearGradient(0, 0, 0, tuval.clientHeight || 256);
      dolgu.addColorStop(0, rgba(MARKA, 0.25));
      dolgu.addColorStop(1, rgba(MARKA, 0));
      var ds = [{ label: s1.ad, data: s1.degerler, borderColor: MARKA, backgroundColor: g.secenek.alan ? dolgu : MARKA, borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, pointHoverBackgroundColor: MARKA, pointHoverBorderColor: ZEMIN, pointHoverBorderWidth: 2, tension: 0.35, fill: Boolean(g.secenek.alan) }];
      if (s2) ds.push({ label: s2.ad, data: s2.degerler, borderColor: IKINCI, borderDash: [6, 4], borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, tension: 0.35, fill: false });
      cfg = { type: "line", data: { labels: g.etiketler, datasets: ds }, options: { responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false }, plugins: { legend: { display: Boolean(s2), position: "bottom" }, tooltip: tip }, scales: eksen } };
    } else if (g.tur === "bar") {
      var yatay = Boolean(g.secenek.yatay), yigin = Boolean(g.secenek.yigin);
      var bds = [{ label: s1.ad, data: s1.degerler, backgroundColor: MARKA, borderRadius: 4, maxBarThickness: 40 }];
      if (s2) bds.push({ label: s2.ad, data: s2.degerler, backgroundColor: rgba(MARKA, 0.45), borderRadius: 4, maxBarThickness: 40 });
      var ex = { grid: { display: false }, ticks: { color: METIN }, stacked: yigin };
      var ey = { beginAtZero: true, grid: { color: CIZGI }, ticks: { color: METIN, callback: f }, stacked: yigin };
      cfg = { type: "bar", data: { labels: g.etiketler, datasets: bds }, options: { indexAxis: yatay ? "y" : "x", responsive: true, maintainAspectRatio: false, plugins: { legend: { display: Boolean(s2), position: "bottom" }, tooltip: tip }, scales: yatay ? { x: ey, y: ex } : { x: ex, y: ey } } };
    } else if (g.tur === "combo") {
      cfg = { type: "bar", data: { labels: g.etiketler, datasets: [
        { type: "bar", label: s1.ad, data: s1.degerler, backgroundColor: MARKA, borderRadius: 4, maxBarThickness: 40, order: 2 },
        { type: "line", label: s2 ? s2.ad : "Hedef", data: s2 ? s2.degerler : [], borderColor: IKINCI, borderDash: [6, 4], borderWidth: 2, pointRadius: 0, stepped: true, fill: false, order: 1 },
      ] }, options: { responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false }, plugins: { legend: { position: "bottom" }, tooltip: tip }, scales: eksen } };
    } else if (g.tur === "doughnut" || g.tur === "pie" || g.tur === "polarArea") {
      var renk = tonlar(s1.degerler.length);
      var pay = { callbacks: { label: function (o) { var t = o.dataset.data.reduce(function (a, b) { return a + b; }, 0) || 1; return o.label + ": " + f(o.raw) + " (%" + Math.round((o.raw / t) * 100) + ")"; } } };
      cfg = { type: g.tur, data: { labels: g.etiketler, datasets: [{ label: s1.ad, data: s1.degerler, backgroundColor: g.tur === "polarArea" ? renk.map(function (r) { return r.replace("rgb(", "rgba(").replace(")", ",0.85)"); }) : renk, borderColor: ZEMIN, borderWidth: 2 }] },
        options: { responsive: true, maintainAspectRatio: false, cutout: g.tur === "doughnut" ? "70%" : undefined, plugins: { legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 8 } }, tooltip: pay }, scales: g.tur === "polarArea" ? { r: { grid: { color: CIZGI }, ticks: { display: false } } } : undefined } };
    } else if (g.tur === "radar") {
      var rds = [{ label: s1.ad, data: s1.degerler, borderColor: MARKA, backgroundColor: rgba(MARKA, 0.2), borderWidth: 2, pointBackgroundColor: MARKA, pointRadius: 3 }];
      if (s2) rds.push({ label: s2.ad, data: s2.degerler, borderColor: IKINCI, backgroundColor: rgba(METIN, 0.12), borderWidth: 2, pointBackgroundColor: IKINCI, pointRadius: 3 });
      cfg = { type: "radar", data: { labels: g.etiketler, datasets: rds }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: Boolean(s2), position: "bottom" }, tooltip: tip }, scales: { r: { beginAtZero: true, grid: { color: CIZGI }, angleLines: { color: CIZGI }, pointLabels: { color: METIN }, ticks: { display: false } } } } };
    } else if (g.tur === "sparkline") {
      cfg = { type: "line", data: { labels: g.etiketler, datasets: [{ data: s1.degerler, borderColor: MARKA, borderWidth: 2, pointRadius: 0, tension: 0.35, fill: false }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { enabled: false } }, scales: { x: { display: false }, y: { display: false } }, events: [] } };
    } else return;
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) cfg.options.animation = false;
    // Ekran daralınca Chart.js yeniden boyutlanana kadar tuval kabından taşmasın
    tuval.style.maxWidth = "100%";
    new Chart(tuval, cfg);
  }
  var hepsi = document.querySelectorAll("canvas[data-grafik]");
  for (var i = 0; i < hepsi.length; i++) kur(hepsi[i]);
})();
