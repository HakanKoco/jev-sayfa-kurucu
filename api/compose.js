// POST /api/compose — içeriğe göre üç aday ana sayfa kurar ve Jev'e en iyisini seçtirir.
// { garaj: true } ile: Jev tasarım yönlerini ve her bölümün parçalarını olasılığa göre sıralar, seçimi kullanıcı yapar.
// { otomatik: true, marka, cumle } ile: kullanıcı yalnızca site adını ve tek cümle yazar; Jev sektörü, girecek bölümleri,
//   tasarım yönünü (1. istek), grafiğin konusunu ve zemin desenini (2. istek), her bölümün parçasını (3. istek)
//   seçer. Sonuç garajın durumuyla aynı biçimdedir;
//   kullanıcı isterse garajda düzeltir.
//  1. Jev tasarım yönünü seçer (8 yönden; en olası üçü alınır).
//  2. Her yön için her bölümde kod uygun bileşenleri eler ve yöne göre 5 aday sıralar; Jev birini seçer.
//  3. Kod sayfa ritmini düzeltir, zeminleri dağıtır, özgünlük puanını hesaplar.
//  4. Jev eleştirmen olarak üç sayfadan birini seçer.
// Jev'e ulaşılamazsa sorular Gemini'ye sorulur; o da olmazsa kurallar seçer ve cevapta açıkça yazılır.
// Sayfa HTML'i tarayıcıda birleştirilir.
import { withApi } from "../lib/http.js";
import { textAsk, ProviderError } from "../lib/providers.js";
import { validateContent, ContentError, SECTION_LABEL } from "../public/shared/content.js";
import { buildState, yonSorusu, ucYon, bolumSorulari, sayfaKur, elestirmenSorusu, elestirmenOku, hazirla, listeler, garajListeleri, garajSorulari, garajSirala, yonSiralamasi } from "../public/shared/secim.js";
import { YONLER } from "../public/shared/yonler.js";
import { SEKTOR } from "../public/shared/sablonlar.js";
import { sektorSorusu, bolumKararSorulari, sektorOku, bolumKararlari, otomatikIcerik, otomatikGirdi, grafikKonuSorusu, grafikKonuOku, desenSorusu, desenOku } from "../public/shared/otomatik.js";

const CONTEXT =
  "Aşağıda bir web sitesi ana sayfasının içeriği ve içerikten ölçülen özellikler var. Bu sayfa hazır bileşen kütüphanelerinden kurulacak. " +
  "Amacımız, yapay zekâ ile üretilmiş sitelerin sıradan görünümünden uzak, bir tasarımcının elinden çıkmış gibi duran bir sayfa. " +
  "YALNIZCA verilen seçeneklerden birini seç.";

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

async function otomatik(body) {
  const g = otomatikGirdi(body);
  if (g.hata) throw Object.assign(new Error(g.hata), { status: 400 });
  const durum = { provider: null, model: null, uyari: null };
  // 1. istek: sektör (kullanıcı değiştirdiyse sorulmaz), bölümler ve tasarım yönü, hepsi kullanıcının cümlesinden
  const st1 = { marka: g.marka, is: g.cumle, ...(g.sektor ? { sektor: SEKTOR[g.sektor].ad } : {}) };
  const c1 = await sor(st1, { ...(g.sektor ? {} : sektorSorusu()), ...bolumKararSorulari(), ...yonSorusu() }, durum);
  const sektor = g.sektor ? { secilen: g.sektor, siralama: [], kaynak: "kullanici" } : sektorOku(c1.sektor, g.cumle);
  const bolumKarar = bolumKararlari(c1);
  const ilk = otomatikIcerik({ marka: g.marka, cumle: g.cumle, sektor: sektor.secilen, grafikKonu: g.grafik });
  const yon = yonSiralamasi(c1.yon, validateContent({ ...ilk.icerik, renk: "#2b44b8", renkOzel: false }));
  const secilen = yon.siralama[0].yon;
  // 2. istek: sektör ve yön belli; grafiğin konusu (sektörün örnek konuları) ve zemin deseni (yöne yakışanlar)
  const st2 = { marka: g.marka, is: g.cumle, sektor: SEKTOR[sektor.secilen].ad, yon: YONLER[secilen].ad };
  const c2 = await sor(st2, { ...(g.grafik ? {} : grafikKonuSorusu(sektor.secilen)), ...desenSorusu(secilen) }, durum);
  const grafik = g.grafik ? { secilen: g.grafik, siralama: [], kaynak: "kullanici" } : grafikKonuOku(c2.grafik, sektor.secilen);
  const desen = desenOku(c2.desen, secilen);
  const { icerik, ornekler } = otomatikIcerik({ marka: g.marka, cumle: g.cumle, sektor: sektor.secilen, grafikKonu: grafik.secilen });
  // Jev'e parçalar için bütün bölümler gider (garajda sonradan açılabilsinler); sayfaya girmeyenler tarayıcıda kapatılır
  const content = validateContent({ ...icerik, renk: "#2b44b8", renkOzel: false });
  // 3. istek: seçilen yönde her bölümün parçaları (grafikte grafik türü verinin biçimine göre elenir ve sıralanır)
  const { s, secs } = hazirla(content);
  const G = garajListeleri(content, s, secs, secilen);
  const state = { ...buildState(content), sektor: SEKTOR[sektor.secilen].ad, yon: YONLER[secilen].ad };
  const bolumler = garajSirala(G, await sor(state, garajSorulari(secilen, G), durum));
  return { ...durum, otomatik: { marka: g.marka, cumle: g.cumle, sektor, bolumKarar, grafik, desen }, icerik, ornekler, yon, secilen, bolumler };
}

export default withApi(
  async (body) => {
    if (body.otomatik) return otomatik(body);
    let content;
    try {
      content = validateContent(body.content);
    } catch (e) {
      if (e instanceof ContentError) throw Object.assign(new Error(e.message), { status: 400 });
      throw e;
    }
    const durum = { provider: null, model: null, uyari: null };
    const state = buildState(content);
    const { s, secs } = hazirla(content);

    // Garaj: kullanıcı seçer, Jev sıralar. Yön verilmemişse önce sekiz yön sıralanır; sonra seçilen yön için her bölümün parçaları.
    if (body.garaj) {
      if (body.sektor && SEKTOR[body.sektor]) state.sektor = SEKTOR[body.sektor].ad;
      let yon = null;
      let secilen = typeof body.yon === "string" && YONLER[body.yon] ? body.yon : null;
      if (!secilen) {
        yon = yonSiralamasi((await sor(state, yonSorusu(), durum)).yon, content);
        secilen = yon.siralama[0].yon;
      }
      const G = garajListeleri(content, s, secs, secilen);
      const bolumler = garajSirala(G, await sor({ ...state, yon: YONLER[secilen].ad }, garajSorulari(secilen, G), durum));
      return { ...durum, yon, secilen, bolumler };
    }

    // 1. tasarım yönü
    const yonCevap = await sor(state, yonSorusu(), durum);
    const yon = ucYon(yonCevap.yon, content);

    // 2. bölümler (üç yön için tek istekte)
    const L = listeler(content, s, secs, yon.yonler);
    const bolumCevap = await sor({ ...state, yonler: yon.yonler }, bolumSorulari(content, yon.yonler, L), durum);
    const sayfalar = yon.yonler.map((y, i) => sayfaKur(i, y, content, s, L, bolumCevap));

    // 3. eleştirmen
    const elCevap = await sor(state, elestirmenSorusu(sayfalar), durum);
    const elestirmen = elestirmenOku(elCevap.elestirmen, sayfalar);

    const eksik = secs.filter((sec) => !L[0][sec]).map((sec) => SECTION_LABEL[sec]);
    return { ...durum, content, yon, sayfalar, elestirmen, eksik };
  },
  { route: "compose", maxBytes: 60_000 },
);
