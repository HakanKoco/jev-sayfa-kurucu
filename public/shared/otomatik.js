// Otomatik kurulum: kullanıcı yalnızca sitenin adını ve ne iş yaptığını anlatan tek bir cümle yazar.
// Jev bu cümleden (1) sektörü, (2) hangi bölümlerin sayfaya gireceğini, (3) tasarım yönünü ve (4) her bölümün
// parçasını seçer. Model metin yazmaz: kullanıcının cümlesi giriş açıklaması olur, diğer yazılar sektör
// şablonundaki sabit örneklerdir ve örnek olarak işaretlenir. Sunucu (api/compose.js) ve tarayıcıdaki
// kural yedeği aynı fonksiyonları kullanır.
import { SEKTORLER, SEKTOR, sablonIcerik } from "./sablonlar.js";

/** Jev'in girsin/girmesin kararı verdiği bölümler (üst menü, giriş ve alt bilgi her sayfada vardır) */
export const KARAR_BOLUMLERI = ["ozellikler", "adimlar", "rakamlar", "fiyatlar", "sss", "cagri"];

const BOLUM_TARIFI = {
  ozellikler: "Özellikler: işin sunduğu üç dört şeyi (ürün, hizmet, bölüm) kısa başlık ve açıklamayla tanıtan bölüm.",
  adimlar: "Adımlar: müşterinin nasıl başlayacağını (sipariş, randevu, kayıt) üç adımda anlatan bölüm.",
  rakamlar: "Rakamlar: işi sayılarla anlatan bölüm (müşteri sayısı, yıl, kapasite gibi); gerçek sayılar gerektirir.",
  fiyatlar: "Fiyatlar: paketleri ve fiyatlarını yan yana karşılaştıran bölüm; gerçek fiyatlar gerektirir.",
  sss: "Sık sorulanlar: ziyaretçinin aklındaki soruları (rezervasyon, iade, ulaşım gibi) cevaplayan bölüm.",
  cagri: "Çağrı: sayfanın sonunda ziyaretçiyi harekete geçiren kutu (randevu al, sipariş ver, bize yaz).",
};
/** Jev'e ulaşılamazsa kural: sayı ve fiyat gerektiren bölümler başta kapalı */
const KURAL_GIRSIN = { ozellikler: true, adimlar: true, rakamlar: false, fiyatlar: false, sss: true, cagri: true };

const SEKTOR_ANAHTAR = {
  kafe: /kahve|kafe|cafe|restoran|lokanta|fırın|pastane|tatlı|burger|pizza|yemek|mutfak|bar\b|meyhane/i,
  yazilim: /yazılım|uygulama|saas|platform|dijital|web sitesi|api|bulut|otomasyon|yapay zek|startup|girişim/i,
  saglik: /klinik|sağlık|doktor|diş|hastane|terapi|fizyoterapi|psikolog|diyetisyen|veteriner|eczane|muayene/i,
  spor: /spor|futbol|basketbol|voleybol|yüzme|fitness|salon|pilates|yoga|dövüş|tenis|kulüp|antrenman/i,
  egitim: /kurs|okul|dershane|özel ders|eğitim|öğretmen|dil |etüt|sınav|akademi|atölye dersi/i,
  guzellik: /kuaför|berber|güzellik|bakım|cilt|tırnak|makyaj|spa|masaj|epilasyon/i,
  etkinlik: /festival|konser|etkinlik|organizasyon|düğün|parti|fuar|konferans|tiyatro|gösteri/i,
  dukkan: /mağaza|dükkan|dükkân|butik|el yapımı|seramik|takı|giyim|ürün|satış|e-ticaret|çiçek/i,
  hizmet: /danışman|hukuk|avukat|muhasebe|mimar|ajans|tadilat|temizlik|nakliyat|sigorta|emlak|tamir/i,
};

/** Sektör sorusu: on sektörden biri */
export function sektorSorusu() {
  return {
    sektor: {
      type: "choice",
      instructions: "Kullanıcı sitesinin adını ve ne iş yaptığını bir cümleyle yazdı. Bu iş aşağıdaki türlerden hangisine giriyor? Hiçbiri uymuyorsa \"Başka bir iş\"i seç.",
      criteria: Object.fromEntries(SEKTORLER.map((s) => [s.id, `${s.ad}. Örnek ana başlık: "${s.ornekBaslik}"`])),
    },
  };
}

/** Her bölüm için girsin/girmesin sorusu: anahtar b_{bölüm} */
export function bolumKararSorulari() {
  return Object.fromEntries(KARAR_BOLUMLERI.map((sec) => [`b_${sec}`, {
    type: "choice",
    instructions: `Bu işin ana sayfasında şu bölüm olmalı mı? ${BOLUM_TARIFI[sec]} Ziyaretçiye gerçekten yardım edecekse "girsin", gereksiz kalabalık ya da bu iş için yanıltıcı olacaksa "girmesin" seç.`,
    criteria: {
      girsin: "Bu iş için ana sayfada bu bölüm olmalı; ziyaretçinin karar vermesine yardım eder.",
      girmesin: "Bu iş için gereksiz; ana sayfa bu bölüm olmadan daha sade ve dürüst olur.",
    },
  }]));
}

const okunan = (ans, keys) => (ans && ans.type === "choice" && keys.includes(ans.value) ? ans : null);

/** Sektör cevabı → { secilen, siralama: [{ id, olasilik }], kaynak } ; cevap yoksa cümledeki anahtar kelimeler */
export function sektorOku(ans, cumle) {
  const ids = SEKTORLER.map((s) => s.id);
  const r = okunan(ans, ids);
  if (r?.probabilities) {
    const siralama = ids.map((id) => ({ id, olasilik: Number(r.probabilities[id]) || 0 })).sort((a, b) => b.olasilik - a.olasilik);
    return { secilen: siralama[0].id, siralama, kaynak: "jev" };
  }
  if (r) return { secilen: r.value, siralama: [{ id: r.value, olasilik: null }], kaynak: "jev" };
  return { secilen: kuralSektor(cumle), siralama: [], kaynak: "kural" };
}

export function kuralSektor(cumle) {
  const t = String(cumle || "").toLocaleLowerCase("tr");
  let en = "diger";
  let enSayi = 0;
  for (const [id, re] of Object.entries(SEKTOR_ANAHTAR)) {
    const n = (t.match(new RegExp(re.source, "gi")) || []).length;
    if (n > enSayi) { en = id; enSayi = n; }
  }
  return en;
}

/** Bölüm cevapları → { bölüm: { girsin, olasilik, kaynak } } ; olasılık "girsin"in olasılığıdır */
export function bolumKararlari(cevaplar) {
  return Object.fromEntries(KARAR_BOLUMLERI.map((sec) => {
    const r = okunan(cevaplar?.[`b_${sec}`], ["girsin", "girmesin"]);
    if (!r) return [sec, { girsin: KURAL_GIRSIN[sec], olasilik: null, kaynak: "kural" }];
    const p = r.probabilities ? Number(r.probabilities.girsin) || 0 : r.value === "girsin" ? 1 : 0;
    return [sec, { girsin: r.probabilities ? p >= 0.5 : r.value === "girsin", olasilik: r.probabilities ? p : null, kaynak: "jev" }];
  }));
}

/**
 * Otomatik içerik: sektör şablonu + kullanıcının cümlesi giriş açıklaması olarak.
 * Ana başlık sektörün örnek başlığıdır ve örnek olarak işaretlenir; açıklama kullanıcınındır.
 */
export function otomatikIcerik({ marka, cumle, sektor }) {
  const t = SEKTOR[sektor] || SEKTOR.diger;
  const { icerik, ornekler } = sablonIcerik({ marka, sektor: t.id, baslik: t.ornekBaslik });
  icerik.giris.metin = cumle;
  const isaretli = ornekler.filter((y) => y !== "giris.metin");
  return { icerik, ornekler: ["giris.baslik", ...isaretli] };
}

/** Kullanıcı girdisi: site adı 2–60, cümle 8–240 karakter */
export function otomatikGirdi(body) {
  const tek = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
  const marka = tek(body?.marka);
  const cumle = tek(body?.cumle);
  if (marka.length < 2 || marka.length > 60) return { hata: "Sitenin adı 2 ile 60 karakter arasında olmalı." };
  if (cumle.length < 8 || cumle.length > 240) return { hata: "Ne iş yaptığını 8 ile 240 karakter arasında, bir cümleyle anlat." };
  const sektor = typeof body?.sektor === "string" && SEKTOR[body.sektor] ? body.sektor : null;
  return { marka, cumle, sektor };
}
