// POST /api/tuval — tuvale yazılan niyeti sayfaya uygular.
// { komut: "girişin altına bir grafik ekle: Ocak 120, Şubat 150", durum: { marka, is, yon, desen, bloklar, sayac } }
//  1. Kurallar yazıyı komutlara böler ve kelimelerden eylemi, türü, yeri, hedefi, tırnaklı metni ve veriyi çıkarır.
//  2. Jev, kuralların bulamadıklarını sabit seçenekler arasından seçer (1. istek).
//  3. Komutlar uygulanır; yeni ya da değişen her blok için kod uygun parçaları süzer (veri biçimi, istenen tür, stil).
//  4. Jev parçayı seçer (2. istek); her seçimin gerekçesi olasılığıyla yazılır.
// Model metin yazmaz. Jev'e ulaşılamazsa Gemini, o da yoksa kurallar seçer ve cevapta açıkça yazılır.
import { withApi } from "../lib/http.js";
import { textAsk, ProviderError } from "../lib/providers.js";
import { durumDogrula, tuvalPlan, tuvalUygula, tuvalBitir } from "../public/shared/tuval-kur.js";
import { blokTarifi } from "../public/shared/tuval-dil.js";
import { YONLER } from "../public/shared/yonler.js";

const CONTEXT =
  "Kullanıcı bir web sayfası tuvaline ne istediğini Türkçe, serbestçe yazıyor. Sayfa hazır bileşen kütüphanelerinden kuruluyor. " +
  "Kullanıcının ne demek istediğini anla ve YALNIZCA verilen seçeneklerden birini seç.";

async function sor(state, questions, durum) {
  if (!Object.keys(questions).length) return {};
  try {
    const r = await textAsk(state, questions, { context: CONTEXT });
    durum.provider ||= r.provider;
    durum.model ||= r.model;
    return r.answers || {};
  } catch (e) {
    if (!(e instanceof ProviderError)) throw e;
    durum.uyari ||= `Model şu an cevap veremedi (${e.message}); kalan seçimler kurallara göre yapıldı.`;
    return {};
  }
}

export default withApi(
  async (body) => {
    const komut = typeof body.komut === "string" ? body.komut.replace(/\s+\n/g, "\n").trim().slice(0, 600) : "";
    if (komut.length < 2) throw Object.assign(new Error("Tuvale ne istediğini yaz."), { status: 400 });
    const d = durumDogrula(body.durum || {});
    const sonuc = { provider: null, model: null, uyari: null };
    const plan = tuvalPlan(d, komut);
    const c1 = await sor({ site: d.marka, is: d.is || undefined, sayfadakiBloklar: d.bloklar.map(blokTarifi), komutlar: plan.komutlar.map((k) => k.ham) }, plan.sorular, sonuc);
    const ara = tuvalUygula(d, plan, c1);
    const istekler = Object.fromEntries(ara.secilecek.map((x) => [x.anahtar, x.k.ham]));
    const c2 = await sor({ site: d.marka, is: d.is || undefined, yon: YONLER[ara.durum.yon].ad, istekler }, ara.sorular, sonuc);
    const son = tuvalBitir(ara, c2);
    return { ...sonuc, durum: son.durum, islemler: son.islemler, soruldu: { anlama: Object.keys(plan.sorular), parca: Object.keys(ara.sorular) } };
  },
  { route: "tuval", maxBytes: 150_000 },
);
