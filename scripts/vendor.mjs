// Aday bileşen havuzunu üç açık kaynak kütüphaneden kopyalar (hepsi MIT):
//   HyperUI      github.com/markmead/hyperui       (Tailwind v4, düz HTML)
//   Meraki UI    github.com/merakiuilabs/merakiui   (Tailwind, düz HTML; Alpine.js gerektirenler alınmadı)
//   Charts.css   github.com/ChartsCSS/charts.css   (yalnızca CSS ile grafik)
// Yalnızca açık tema alınır: "dark:" sınıfları, Alpine öznitelikleri ve <script> etiketleri çıkarılır;
// "w-screen" sınıfı "w-full" yapılır (100vw, kaydırma çubuğu olan tarayıcılarda yatay taşmaya yol açıyor).
// İçerik doldurma çalışma anında tarayıcıda yapılır (public/shared/render.js).
// Kullanım: node scripts/vendor.mjs [kaynak klasörü]   (varsayılan ../vendor: hyperui/, merakiui/, charts.css/)
import fs from "node:fs";
import path from "node:path";
import { parseHTML } from "linkedom";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const src = path.resolve(process.argv[2] || path.join(root, "../vendor"));
const out = path.join(root, "public/bilesen");

const HYPERUI = [
  "headers/1", "headers/2", "headers/3",
  "banners/1", "banners/2", "banners/3", "sections/5",
  "feature-grids/1", "feature-grids/2", "feature-grids/3", "feature-grids/4", "feature-grids/5",
  "stats/1", "pricing/1", "pricing/2",
  "faqs/1", "faqs/2", "faqs/3",
  "ctas/5", "ctas/7", "ctas/1",
  "footers/2", "footers/3", "footers/5", "footers/6",
];
// Meraki: [dosya, seçilecek öğe]
const MERAKI = [
  ["heros/BackgroundImage", "div.bg-cover"],
  ["features/Cards", "section"],
  ["features/Simple", "section"],
  ["faq/Grid", "section"],
  ["pricing/Popular", "section"],
  ["cta/Simple", "section"],
  ["cta/Card", "section"],
];

function clean(el) {
  for (const n of [el, ...el.querySelectorAll("*")]) {
    for (const a of [...n.attributes]) {
      if (/^(x-|@|:)/.test(a.name)) n.removeAttribute(a.name);
    }
    const cls = n.getAttribute("class");
    if (cls != null) {
      // w-screen (100vw) dikey kaydırma çubuğu olan tarayıcılarda (Windows) sayfayı yatay taşırır: w-full yapılır.
      const kept = cls.split(/\s+/).filter((c) => c && !c.startsWith("dark:") && c !== "capitalize").map((c) => (c === "w-screen" ? "w-full" : c));
      if (kept.length) n.setAttribute("class", kept.join(" "));
      else n.removeAttribute("class");
    }
  }
  el.querySelectorAll("script").forEach((s) => s.remove());
  return el;
}

const notes = [];
const gitHead = (dir) => {
  try {
    let h = fs.readFileSync(path.join(dir, ".git/HEAD"), "utf8").trim();
    if (h.startsWith("ref:")) h = fs.readFileSync(path.join(dir, ".git", h.slice(5)), "utf8").trim();
    return h;
  } catch { return "?"; }
};

// HyperUI
fs.mkdirSync(path.join(out, "hyperui"), { recursive: true });
for (const f of HYPERUI) {
  const html = fs.readFileSync(path.join(src, "hyperui/public/examples/marketing", `${f}.html`), "utf8");
  const body = html.split(/<body[^>]*>/)[1].split("</body>")[0];
  const { document } = parseHTML(`<!doctype html><html><body>${body}</body></html>`);
  clean(document.body);
  fs.writeFileSync(path.join(out, "hyperui", `${f.replace("/", "-")}.html`), document.body.innerHTML.trim() + "\n");
}
fs.copyFileSync(path.join(src, "hyperui/LICENSE"), path.join(out, "hyperui/LICENSE.txt"));
notes.push(`- HyperUI (MIT, Copyright (c) Mark Mead), commit ${gitHead(path.join(src, "hyperui"))}: ${HYPERUI.length} bileşen`);

// Meraki UI
fs.mkdirSync(path.join(out, "meraki"), { recursive: true });
for (const [f, sel] of MERAKI) {
  const html = fs.readFileSync(path.join(src, "merakiui/components", `${f}.html`), "utf8");
  const { document } = parseHTML(html);
  const el = document.querySelector(sel);
  if (!el) throw new Error(`Meraki: ${f} içinde ${sel} bulunamadı`);
  clean(el);
  fs.writeFileSync(path.join(out, "meraki", `${f.replace("/", "-")}.html`), el.outerHTML.trim() + "\n");
}
fs.copyFileSync(path.join(src, "merakiui/LICENSE"), path.join(out, "meraki/LICENSE.txt"));
notes.push(`- Meraki UI (MIT, Copyright (c) 2021 Khatab Wedaa), commit ${gitHead(path.join(src, "merakiui"))}: ${MERAKI.length} bileşen`);

// Charts.css
fs.mkdirSync(path.join(out, "charts"), { recursive: true });
fs.copyFileSync(path.join(src, "charts.css/dist/charts.min.css"), path.join(out, "charts/charts.min.css"));
fs.copyFileSync(path.join(src, "charts.css/LICENSE"), path.join(out, "charts/LICENSE.txt"));
notes.push(`- Charts.css (MIT, Copyright (c) 2020 Rami Yushuvaev), commit ${gitHead(path.join(src, "charts.css"))}: charts.min.css`);

fs.writeFileSync(path.join(out, "KAYNAKLAR.md"), `# Bileşen kaynakları\n\nBu klasördeki bileşenler aşağıdaki açık kaynak kütüphanelerden kopyalandı. İşaretlemeler değiştirilmedi; yalnızca koyu tema sınıfları, Alpine.js öznitelikleri ve betikler çıkarıldı; "w-screen" sınıfı "w-full" yapıldı (kaydırma çubuğu olan tarayıcılarda yatay taşmayı önlemek için).\n\n${notes.join("\n")}\n\nYeniden üretmek için: \`npm run vendor\` ve ardından \`npm run build:css\`.\n`);
console.log(notes.join("\n"));
