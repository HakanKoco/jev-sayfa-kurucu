import { CHARTJS } from "/shared/render.js";
// Kurucunun iki arayüzünün (garaj ve gelişmiş) ortak kullandığı tarayıcı yardımcıları: önizleme çerçevesini ölçekleme,
// indirilecek sayfadan kullanılmayan CSS'i atma, dosya adı.

/** Önizleme çerçevesini gerçek ekran genişliğinde (1280 ya da 390) çizip görünen alana sığdırır. */
export function cerceveYerlesimi(viewport, box, cihaz) {
  const W = viewport.clientWidth - 32;
  const H = viewport.clientHeight - 32;
  if (W <= 0 || H <= 0) return;
  const [base, maxH] = cihaz === "mobil" ? [390, 844] : [1280, 820];
  const scale = Math.min(1, W / base);
  box.style.width = `${base}px`;
  // Çerçeve gerçek bir ekran kadar yüksek olur: "h-screen" kullanan bileşenler önizlemede de gerçekteki gibi görünür
  box.style.height = `${Math.min(maxH, Math.floor(H / scale))}px`;
  box.style.transform = `scale(${scale})`;
  box.style.left = `${16 + Math.max(0, (W - base * scale) / 2)}px`;
}

/**
 * Kullanılmayan CSS'i atar: önizleme belgesindeki ilk <style> (Tailwind) kurallarından yalnızca sayfadaki bir öğeyle
 * eşleşenleri tutar. @layer/@media gibi grup kuralları içleri süzülerek korunur. Hata olursa CSS'e dokunmaz.
 */
export function kucult(html, doc) {
  try {
    const style = doc && doc.querySelector("style");
    if (!style || !style.sheet) return html;
    const eslesir = (sel) => sel.split(",").some((x) => {
      const t = x.replace(/::?[a-z-]+(\([^)]*\))?/gi, "").trim();
      if (!t || t === "*" || /^(html|body|:root)$/.test(t)) return true;
      try { return Boolean(doc.querySelector(t)); } catch { return true; }
    });
    const yaz = (rule) => {
      if (rule.selectorText != null) return eslesir(rule.selectorText) ? rule.cssText : "";
      if (rule.cssRules && !/^@(-webkit-)?keyframes/.test(rule.cssText)) {
        const ic = [...rule.cssRules].map(yaz).join("");
        if (!ic) return /^@layer [^{]+;/.test(rule.cssText) ? rule.cssText : "";
        return `${rule.cssText.slice(0, rule.cssText.indexOf("{"))}{${ic}}`;
      }
      return rule.cssText;
    };
    const css = [...style.sheet.cssRules].map(yaz).join("\n");
    const i = html.indexOf("<style>");
    const j = html.indexOf("</style>", i);
    return i < 0 || j < 0 ? html : `${html.slice(0, i)}<style>${css}${html.slice(j)}`;
  } catch {
    return html;
  }
}

/** İndirilen dosyada site içi görseller çalışsın diye mutlak adrese çevirir */
export function mutlak(html) {
  // Chart.js önizlemede sitenin kopyasından yüklenir; indirilen ya da yeni sekmede açılan sayfa sabit sürümlü CDN'i kullanır
  return html
    .replace(`<script src="${CHARTJS.yerel}"></script>`, `<script src="${CHARTJS.cdn}" integrity="${CHARTJS.sri}" crossorigin="anonymous"></script>`).replace(/(src|href)="\/(?!\/)/g, `$1="${location.origin}/`).replace(/url\(&quot;\/(?!\/)/g, `url(&quot;${location.origin}/`);
}

const TR = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
export const dosyaAdi = (marka) => `${(marka || "sayfa").toLocaleLowerCase("tr").replace(/[çğıöşü]/g, (c) => TR[c]).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "sayfa"}-ana-sayfa.html`;

export function indir(html, ad) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
  a.download = ad;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
export function sekmedeAc(html) {
  window.open(URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" })), "_blank", "noopener");
}

export async function cssYukle() {
  const [tailwind, charts, cizim] = await Promise.all(["/bilesen/bilesenler.css", "/bilesen/charts/charts.min.css", "/shared/grafik-cizim.js"].map((u) => fetch(u).then((r) => (r.ok ? r.text() : ""))));
  return { tailwind, charts, cizim };
}

/** Kütüphane kaynak yolunu kısa gösterir: "src/components/oxbow/marketing/features/05.astro" → "features/05" */
export const kisaKaynak = (k) => k.replace(/^src\/(components\/oxbow\/marketing\/|app\/components\/|blocks\/)?/, "").replace(/^(public\/tailwindBrightSections\/|components\/|marketing\/|to-review\/)/, "").replace(/\.(astro|html|js)(#\d+)?$/, "");
