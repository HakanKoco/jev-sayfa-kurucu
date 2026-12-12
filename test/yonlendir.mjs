// Tarayıcı testleri için ağ yönlendirmesi (yan etkisi yok): Google Fonts istekleri aynı yazı tiplerinin
// @fontsource paketlerine, örnek görseller yerel bir fotoğrafa, http://yerel/ adresi public/ klasörüne gider.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const require = createRequire(import.meta.url);
const slug = (f) => f.toLowerCase().replace(/ /g, "-");
function fontCss(url) {
  const u = new URL(url);
  let cssText = "";
  for (const fam of u.searchParams.getAll("family")) {
    const [name, spec = "wght@400"] = fam.split(":");
    const s = slug(name);
    let dir;
    try { dir = path.dirname(require.resolve(`@fontsource/${s}/package.json`)); } catch { continue; } // paket yoksa sistem yazı tipi
    const weights = [...spec.matchAll(/(?:^|[;@,])(?:[01],)?(\d{3})/g)].map((m) => m[1]);
    const italic = spec.startsWith("ital");
    for (const w of new Set(weights)) {
      for (const f of [`${w}.css`, ...(italic ? [`${w}-italic.css`] : [])]) {
        const p = path.join(dir, f);
        if (fs.existsSync(p)) cssText += fs.readFileSync(p, "utf8").replace(/url\(\.\/files\//g, `url(http://fonts.yerel/${s}/files/`);
      }
    }
  }
  return cssText;
}
export async function yonlendir(page) {
  const foto = fs.readFileSync(path.join(root, "test/fixtures/foto.jpg"));
  await page.route(/fonts\.googleapis\.com\/css2/, (r) => r.fulfill({ status: 200, contentType: "text/css", body: fontCss(r.request().url()) }));
  await page.route(/fonts\.gstatic\.com/, (r) => r.abort());
  await page.route(/fonts\.yerel\//, (r) => {
    const m = new URL(r.request().url()).pathname.match(/^\/([^/]+)\/files\/(.+)$/);
    const dir = path.dirname(require.resolve(`@fontsource/${m[1]}/package.json`));
    r.fulfill({ status: 200, contentType: "font/woff2", body: fs.readFileSync(path.join(dir, "files", m[2])) });
  });
  await page.route(/images\.unsplash\.com|images\.example/, (r) => r.fulfill({ status: 200, contentType: "image/jpeg", body: foto }));
  await page.route(/^http:\/\/yerel\//, (r) => {
    const p = path.join(root, "public", new URL(r.request().url()).pathname);
    fs.existsSync(p) ? r.fulfill({ status: 200, body: fs.readFileSync(p) }) : r.fulfill({ status: 404, body: "" });
  });
}

