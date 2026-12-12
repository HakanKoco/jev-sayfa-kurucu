// Kontak sayfası: havuzdaki her bileşeni aynı örnek içerikle doldurup küçük resimlerini yan yana dizer.
// Elle küratörlük için (hangi bileşen doldurulunca iyi duruyor, hangisi bozuluyor).
// Kullanım: node test/kontak.mjs [bölüm ...] [--yon=teknik]  → test/out/kontak/<bölüm>-<n>.png
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { parseHTML } from "linkedom";
import { validateContent } from "../public/shared/content.js";
import { doldur } from "../public/shared/doldur.js";
import { HAVUZ } from "../public/shared/havuz.js";
import { yonCss, fontUrl, YONLER } from "../public/shared/yonler.js";
import { yonlendir } from "./yonlendir.mjs";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const out = path.join(root, "test/out/kontak");
fs.mkdirSync(out, { recursive: true });
const IMG = "https://images.unsplash.com/photo-1";
const ornek = validateContent({
  marka: "Defterim",
  menu: [{ etiket: "Özellikler", adres: "#" }, { etiket: "Fiyatlar", adres: "#" }, { etiket: "SSS", adres: "#" }],
  dugme: { etiket: "Ücretsiz dene", adres: "#" },
  giris: { baslik: "Faturanı 30 saniyede kes", metin: "Küçük işletmeler için e-fatura, tahsilat takibi ve gelir-gider defteri tek uygulamada.", birincil: { etiket: "Ücretsiz dene", adres: "#" }, ikincil: { etiket: "Fiyatları gör", adres: "#" }, gorsel: IMG, gorsel_aciklama: "Masada açık defter" },
  ozellikler: { baslik: "Neler yapabilirsin?", metin: "Her şey tek ekranda.", liste: ["E-fatura", "Tahsilat", "Stok", "Raporlar", "Banka eşleme", "Mobil"].slice(0, 6).map((b) => ({ baslik: b, metin: `${b} için kısa ve anlaşılır bir açıklama cümlesi.` })) },
  adimlar: { baslik: "Nasıl çalışır?", liste: ["Hesap aç", "Bilgileri gir", "Faturanı gönder"].map((b) => ({ baslik: b, metin: `${b} adımı birkaç dakika sürer.` })) },
  rakamlar: { baslik: "Rakamlarla", liste: [["4.200", "işletme"], ["1,1 milyon", "fatura"], ["%99,9", "çalışma süresi"]].map(([d, e]) => ({ deger: d, etiket: e })) },
  fiyatlar: { baslik: "Fiyatlar", metin: "İstediğin zaman iptal et.", liste: [["Başlangıç", "199 TL"], ["İşletme", "449 TL"], ["Kurumsal", "899 TL"]].map(([a, f], i) => ({ ad: a, fiyat: f, donem: "/ay", aciklama: "Kısa bir paket açıklaması.", ozellikler: ["Ayda 50 fatura", "1 kullanıcı", "E-posta destek"], one_cikan: i === 1, dugme: { etiket: "Seç", adres: "#" } })) },
  sss: { baslik: "Sık sorulanlar", liste: ["Deneme süresi var mı?", "Verilerim nerede?", "İptal edebilir miyim?", "Destek var mı?"].map((q) => ({ soru: q, cevap: "Evet, kısa ve net bir cevap burada duruyor." })) },
  yorumlar: { baslik: "Kullananlar ne diyor?", liste: [["Ayşe K.", "Kafe sahibi"], ["Mert D.", "Muhasebeci"], ["Elif T.", "Tasarımcı"]].map(([a, u]) => ({ alinti: "Fatura kesmek artık bir dakikamı alıyor; ay sonunda raporlar hazır bekliyor.", ad: a, unvan: u, gorsel: IMG })) },
  ekip: { baslik: "Ekip", liste: [["Deniz A.", "Kurucu"], ["Can B.", "Geliştirici"], ["Zeynep C.", "Tasarım"], ["Ali D.", "Destek"]].map(([a, u]) => ({ ad: a, unvan: u, metin: "Kısa bir tanıtım cümlesi.", gorsel: IMG })) },
  galeri: { baslik: "Galeri", liste: Array.from({ length: 6 }, (_, i) => ({ gorsel: IMG, aciklama: `Fotoğraf ${i + 1}` })) },
  cagri: { baslik: "İlk faturanı bugün kes", metin: "14 gün ücretsiz; kart bilgisi gerekmez.", birincil: { etiket: "Ücretsiz dene", adres: "#" }, ikincil: { etiket: "Bize yaz", adres: "#" }, gorsel: IMG, gorsel_aciklama: "Ekip" },
  alt: { metin: "© 2026 Defterim", baglantilar: [{ etiket: "Özellikler", adres: "#" }, { etiket: "Fiyatlar", adres: "#" }, { etiket: "Gizlilik", adres: "#" }], adres: "Atakum, Samsun", eposta: "merhaba@defterim.example" },
});
const ornekGorselsiz = { ...ornek, giris: { ...ornek.giris, gorsel: "" }, cagri: { ...ornek.cagri, gorsel: "" } };

if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = createRequire(import.meta.url)(process.env.PW_PATH || "playwright");
  const yon = process.argv.find((a) => a.startsWith("--yon="))?.slice(6) || "teknik";
  const secs = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const tw = fs.readFileSync(path.join(root, "public/bilesen/bilesenler.css"), "utf8");
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await yonlendir(page);
  const PER = 12;
  for (const sec of secs.length ? secs : [...new Set(HAVUZ.map((c) => c.bolum))]) {
    const list = HAVUZ.filter((c) => c.bolum === sec);
    for (let start = 0; start < list.length; start += PER) {
      const chunk = list.slice(start, start + PER);
      const parts = chunk.map((c) => {
        const { document } = parseHTML(`<!doctype html><html><body>${fs.readFileSync(path.join(root, "public/bilesen", `${c.file}.html`), "utf8")}</body></html>`);
        const el = document.body.firstElementChild;
        const icerik = c.oz.gorsel || !c.destek.gorselsiz ? ornek : ornekGorselsiz;
        const r = doldur(el, sec, icerik, { ikon: YONLER[yon].ikon });
        return `<div class="kt" data-id="${c.id}"><div class="kl">${c.id} · ${c.kaynak}${r.ok ? "" : " · SORUN"}</div><div data-zemin="a">${el.outerHTML}</div></div>`;
      });
      const html = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${fontUrl(YONLER[yon])}"><style>${tw}</style><style>${yonCss(yon, null)}</style>
<style>.kt{border-bottom:6px solid #f0f}.kl{font:600 14px/1.4 monospace;background:#ff0;color:#000;padding:4px 8px}</style></head><body>${parts.join("")}</body></html>`;
      await page.setContent(html.replace(/(src|href)="\//g, '$1="http://yerel/'), { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      fs.mkdirSync(path.join(out, "tek"), { recursive: true });
      const n = await page.locator(".kt").count();
      for (let i = 0; i < n; i++) {
        const el = page.locator(".kt").nth(i);
        const id = await el.getAttribute("data-id");
        await el.screenshot({ path: path.join(out, "tek", `${id}.png`) });
      }
      console.log(sec, start, n);
    }
  }
  await browser.close();
}
