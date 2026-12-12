// Ham bileşen HTML'ini ortak bir biçime getirir:
//  - betik, form, Alpine/Angular/Astro öznitelikleri, koyu tema sınıfları atılır
//  - gradyan, bulanık dekor lekeleri, animasyon gibi "yapay zekâ sayfası" süsleri atılır
//  - Tailwind v1/v2 sınıf adları v4'e çevrilir; w-screen → w-full
//  - bağlantı ve görsel adresleri boşaltılır (içerik doldurulurken verilir)

const DROP_TAGS = "script,style,noscript,template,iframe,video,audio,form,input,select,textarea,label,canvas,object,embed";

// v2/v3 → v4 sınıf adı eşlemesi
const RENAME = {
  "flex-grow": "grow", "flex-grow-0": "grow-0", "flex-shrink": "shrink", "flex-shrink-0": "shrink-0",
  "overflow-ellipsis": "text-ellipsis", "decoration-slice": "box-decoration-slice", "decoration-clone": "box-decoration-clone",
  "outline-none": "outline-hidden", "shadow-sm": "shadow-xs", shadow: "shadow-sm", "rounded-sm": "rounded-xs", rounded: "rounded-sm",
  "blur-sm": "", ring: "ring-3", "w-screen": "w-full", "max-w-screen": "max-w-full", "transform": "", "filter": "",
  "title-font": "", "body-font": "", "dark": "",
};
// Süs ve gürültü olarak atılan sınıflar
const DROP_CLASS = [
  /^dark:/, /^(bg-gradient|bg-linear|bg-radial|bg-conic)(-|$)/, /^(from|via|to)-/, /^bg-clip-text$/, /^text-transparent$/,
  /^(blur|backdrop-blur|backdrop-filter|drop-shadow)(-|$)/, /^animate-/, /^(group-|peer-)?hover:(scale|rotate|translate|-translate)/,
  /^(bg|text|border|divide|placeholder|ring)-opacity-/, /^selection:/, /^motion-/, /^tracking-widest$/,
];

function cleanClasses(cls) {
  return cls
    .split(/\s+/)
    .filter(Boolean)
    .map((c) => {
      // varyant önekini koru (md:, lg:, hover: …)
      const i = c.lastIndexOf(":");
      const pre = i >= 0 ? c.slice(0, i + 1) : "";
      const base = i >= 0 ? c.slice(i + 1) : c;
      if (DROP_CLASS.some((r) => r.test(c) || r.test(base))) return "";
      if (Object.hasOwn(RENAME, base)) return RENAME[base] ? pre + RENAME[base] : "";
      if (/^max-w-screen-(sm|md|lg|xl|2xl)$/.test(base)) return pre + base; // v4'te var
      return c;
    })
    .filter(Boolean)
    .join(" ");
}

const isDecor = (el) => {
  const c = el.getAttribute("class") || "";
  const noText = !el.textContent.trim();
  const noImg = !el.querySelector("img");
  return noText && noImg && /\b(absolute|fixed)\b/.test(c) && /(blur|gradient|opacity-|rounded-full|-z-|pointer-events-none|inset-)/.test(c);
};

/**
 * @param {Element} root  bileşenin kök öğesi (linkedom ya da tarayıcı DOM'u)
 * @returns {Element} aynı öğe, yerinde temizlenmiş
 */
export function temizle(root) {
  const doc = root.ownerDocument;
  // Dekoratif öğeleri sınıflar temizlenmeden önce bul
  root.querySelectorAll("*").forEach((el) => { if (isDecor(el)) el.remove(); });
  root.querySelectorAll(DROP_TAGS).forEach((el) => el.remove());
  // HTML yorumları
  const walker = doc.createTreeWalker(root, 128 /* SHOW_COMMENT */);
  const comments = [];
  while (walker.nextNode()) comments.push(walker.currentNode);
  comments.forEach((c) => c.remove());

  for (const el of [root, ...root.querySelectorAll("*")]) {
    for (const a of [...el.attributes]) {
      const n = a.name;
      if (/^(x-|@|:|v-|wire:|on|data-astro|data-v-|_ng|ng-|data-aos|data-testid|aria-controls|aria-expanded|tabindex|id$|for$|style$|loading$|decoding$|srcset$|sizes$|target$|rel$)/.test(n)) {
        // style yalnızca arka plan görseli taşıyorsa işaret olarak kalsın
        if (n === "style" && /background-image/.test(a.value)) { el.setAttribute("data-arka-gorsel", ""); }
        el.removeAttribute(n);
      }
    }
    const cls = el.getAttribute("class");
    if (cls != null) {
      let k = cleanClasses(cls);
      if (/bg-\[url\(/.test(k)) { el.setAttribute("data-arka-gorsel", ""); k = k.replace(/\S*bg-\[url\([^\]]*\)\]\S*/g, "").trim(); }
      if (k) el.setAttribute("class", k);
      else el.removeAttribute("class");
    }
    if (el.tagName === "A") el.setAttribute("href", "#");
    if (el.tagName === "IMG") { el.setAttribute("src", ""); el.setAttribute("alt", ""); }
  }
  // svg'lerin içindeki <title> açıklamaları ve gereksiz öznitelikler
  root.querySelectorAll("svg title, svg desc").forEach((t) => t.remove());
  return root;
}
