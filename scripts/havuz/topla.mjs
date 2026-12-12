// Altı MIT lisanslı kütüphaneden pazarlama bölümlerinin ham HTML'ini toplar.
// Her öğe: { kutuphane, kategori, kaynak (kütüphanedeki yol), html }
// Kütüphane klonları vendor klasöründe beklenir (README'deki "Bileşen havuzunu yeniden üretmek" bölümüne bak).
import fs from "node:fs";
import path from "node:path";
import { parseHTML } from "linkedom";

const read = (f) => fs.readFileSync(f, "utf8");
const ls = (d) => (fs.existsSync(d) ? fs.readdirSync(d).sort() : []);
const body = (html) => parseHTML(html.includes("<html") ? html : `<!doctype html><html><body>${html}</body></html>`).document.body;

/** Bir sayfanın gövdesindeki üst düzey bölümleri ayırır (section/header/nav/footer/div). */
function topLevel(html) {
  const b = body(html);
  return [...b.children].filter((e) => !["SCRIPT", "STYLE", "LINK", "META", "NOSCRIPT"].includes(e.tagName)).map((e) => e.outerHTML);
}

// ---------------------------------------------------------------- HyperUI (Tailwind v4, düz HTML)
const HYPER_KAT = ["headers", "banners", "sections", "feature-grids", "stats", "pricing", "faqs", "ctas", "footers", "testimonials", "team-sections", "logo-clouds", "newsletter-signup", "blog-cards"];
function hyperui(dir) {
  const out = [];
  for (const k of HYPER_KAT) {
    const d = path.join(dir, "public/examples/marketing", k);
    for (const f of ls(d).filter((f) => /^\d+\.html$/.test(f))) {
      const parts = topLevel(read(path.join(d, f)));
      if (parts.length === 1) out.push({ kutuphane: "HyperUI", kategori: k, kaynak: `marketing/${k}/${f}`, html: parts[0] });
    }
  }
  return out;
}

// ---------------------------------------------------------------- Meraki UI (düz HTML, bazıları Alpine.js)
const MERAKI_KAT = ["heros", "features", "cta", "faq", "pricing", "teams", "testimonials", "footers", "navbars", "portfolio", "blog"];
function meraki(dir) {
  const out = [];
  for (const k of MERAKI_KAT) {
    const d = path.join(dir, "components", k);
    for (const f of ls(d).filter((f) => f.endsWith(".html"))) {
      topLevel(read(path.join(d, f))).forEach((html, i) => out.push({ kutuphane: "Meraki UI", kategori: k, kaynak: `components/${k}/${f}${i ? `#${i + 1}` : ""}`, html }));
    }
  }
  return out;
}

// ---------------------------------------------------------------- Oxbow UI (Astro; derlenmiş iframe sayfalarından)
const OXBOW_KAT = ["marketing-heros", "features", "bento-grids", "stats", "steps", "timeline", "pricing", "faq", "cta", "cta-newsletter", "testimonials", "team", "logo-clouds", "footers", "gallery"];
function oxbow(dir) {
  const out = [];
  const base = path.join(dir, "dist/iframe/marketing");
  for (const k of OXBOW_KAT) {
    for (const n of ls(path.join(base, k))) {
      const f = path.join(base, k, n, "index.html");
      if (!fs.existsSync(f)) continue;
      const parts = topLevel(read(f));
      if (parts.length >= 1) out.push({ kutuphane: "Oxbow UI", kategori: k, kaynak: `src/components/oxbow/marketing/${k}/${n}.astro`, html: parts[0] });
    }
  }
  return out;
}

// ---------------------------------------------------------------- Tailblocks (React JSX → statik HTML)
const TB_KAT = ["header", "hero", "feature", "statistic", "step", "pricing", "cta", "testimonial", "team", "footer", "content", "gallery"];
async function tailblocks(dir, tmp) {
  const esbuild = await import("esbuild");
  const React = (await import("react")).default;
  const { renderToStaticMarkup } = await import("react-dom/server");
  const out = [];
  fs.mkdirSync(tmp, { recursive: true });
  // prop-types yalnızca geliştirme uyarısı içindir; boş bir modülle değiştirilir
  const stub = path.join(tmp, "prop-types-stub.cjs");
  fs.writeFileSync(stub, "const p = new Proxy(function () {}, { get: (t, k) => (k === '__esModule' ? false : p), apply: () => p });\nmodule.exports = p;\n");
  for (const k of TB_KAT) {
    const d = path.join(dir, "src/blocks", k, "light");
    for (const f of ls(d).filter((f) => f.endsWith(".js"))) {
      const outfile = path.join(tmp, `${k}-${f.replace(".js", ".cjs")}`);
      await esbuild.build({ entryPoints: [path.join(d, f)], bundle: true, platform: "node", format: "cjs", outfile, external: ["react"], alias: { "prop-types": stub }, loader: { ".js": "jsx" }, jsx: "transform", logLevel: "silent" });
      const mod = (await import(outfile)).default;
      const Comp = mod.default || mod;
      const err = console.error;
      console.error = () => {}; // React geliştirme uyarılarını sustur (prop-types, defaultProps)
      const html = renderToStaticMarkup(React.createElement(Comp, { theme: "indigo" }));
      console.error = err;
      out.push({ kutuphane: "Tailblocks", kategori: k, kaynak: `src/blocks/${k}/light/${f}`, html });
    }
  }
  return out;
}

// ---------------------------------------------------------------- Wicked Blocks (Tailwind v2, düz HTML)
const WB_KAT = { "headers-left": "headers-left", "headers-right": "headers-right", "headers-center": "headers-center", grids: "grids", pricing: "pricing", footers: "footers", navigation: "navigation", gallery: "gallery" };
function wicked(dir) {
  const out = [];
  for (const k of Object.keys(WB_KAT)) {
    const d = path.join(dir, "public/tailwindBrightSections", k);
    for (const f of ls(d).filter((f) => f.endsWith(".html"))) {
      topLevel(read(path.join(d, f))).forEach((html, i) => out.push({ kutuphane: "Wicked Blocks", kategori: k, kaynak: `public/tailwindBrightSections/${k}/${f}${i ? `#${i + 1}` : ""}`, html }));
    }
  }
  for (const k of ["features", "faq", "pricing", "testimonials", "teams"]) {
    const d = path.join(dir, "to-review", k);
    for (const f of ls(d).filter((f) => f.endsWith(".html"))) {
      topLevel(read(path.join(d, f))).forEach((html, i) => out.push({ kutuphane: "Wicked Blocks", kategori: k, kaynak: `to-review/${k}/${f}${i ? `#${i + 1}` : ""}`, html }));
    }
  }
  for (const f of ls(path.join(dir, "cards")).filter((f) => f.startsWith("cta"))) {
    topLevel(read(path.join(dir, "cards", f))).forEach((html, i) => out.push({ kutuphane: "Wicked Blocks", kategori: "cta", kaynak: `cards/${f}${i ? `#${i + 1}` : ""}`, html }));
  }
  return out;
}

// ---------------------------------------------------------------- Mamba UI (Angular şablonları; açık tema değerleriyle çözülür)
const MAMBA_KAT = ["header", "hero", "feature", "stats", "steps", "timeline", "pricing", "faq", "call-to-action", "testimonial", "team", "footer"];
const MAMBA_TEMA = { primary: "-violet-600", primaryLight: "-violet-500", primaryDark: "-violet-700", primaryAlt: "-violet-400", plain: "-gray-400", plainInv: "-gray-600", neutral: "-gray-300", neutralInv: "-gray-700", default: "-gray-100", defaultInv: "-gray-800", contrast: "-gray-50", contrastInv: "-gray-900", dark: "-gray-900", light: "-gray-100", prose: "prose" };
function mambaResolve(tpl) {
  // [ngClass]="['bg' + primary, 'text' + contrast]"  →  class="bg-violet-600 text-gray-50"
  let html = tpl.replace(/\[ngClass\]="\[([^\]]*)\]"/g, (_, list) => {
    const cls = list.split(",").map((p) => {
      const m = p.trim().match(/^'([^']*)'\s*\+\s*(\w+)$/);
      if (m && MAMBA_TEMA[m[2]] != null) return m[1] + MAMBA_TEMA[m[2]];
      const s = p.trim().match(/^'([^']*)'$/);
      return s ? s[1] : "";
    }).filter(Boolean);
    return `data-ngclass="${cls.join(" ")}"`;
  });
  // Angular'a özgü öznitelikleri at
  html = html.replace(/\s(\*ng\w+|\[[\w.]+\]|\(\w+\)|#\w+)="[^"]*"/g, "").replace(/\s(routerLink|ngModel)\b(="[^"]*")?/g, "");
  if (/\{\{|<custom-|<ng-/.test(html)) return null; // açılmamış bağlama kaldıysa kullanma
  const b = body(html);
  b.querySelectorAll("[data-ngclass]").forEach((e) => {
    e.setAttribute("class", `${e.getAttribute("class") || ""} ${e.getAttribute("data-ngclass")}`.trim());
    e.removeAttribute("data-ngclass");
  });
  return b.innerHTML;
}
function mamba(dir) {
  const out = [];
  for (const k of MAMBA_KAT) {
    const d = path.join(dir, "src/app/components", k);
    for (const sub of ls(d).filter((s) => fs.statSync(path.join(d, s)).isDirectory())) {
      const f = path.join(d, sub, `${sub}.component.html`);
      if (!fs.existsSync(f)) continue;
      const html = mambaResolve(read(f));
      if (!html) continue;
      topLevel(html).forEach((h, i) => out.push({ kutuphane: "Mamba UI", kategori: k, kaynak: `src/app/components/${k}/${sub}${i ? `#${i + 1}` : ""}`, html: h }));
    }
  }
  return out;
}

export async function topla(vendor, tmp) {
  const parts = [
    hyperui(path.join(vendor, "hyperui")),
    meraki(path.join(vendor, "merakiui")),
    oxbow(path.join(vendor, "oxbow")),
    await tailblocks(path.join(vendor, "tailblocks"), tmp),
    wicked(path.join(vendor, "wickedblocks")),
    mamba(path.join(vendor, "mamba-ui")),
  ];
  return parts.flat();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const all = await topla(process.argv[2] || path.resolve("../vendor"), path.resolve("node_modules/.cache/tailblocks"));
  const by = {};
  for (const x of all) by[`${x.kutuphane} / ${x.kategori}`] = (by[`${x.kutuphane} / ${x.kategori}`] || 0) + 1;
  console.log(all.length, by);
}
