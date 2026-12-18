// /api/compose ve /api/health: sahte Jev ve sahte Gemini ile.
import assert from "node:assert/strict";
import { startJev, startGemini } from "./mocks.mjs";
import { startDevServer } from "../dev-server.mjs";
import { PRESETS } from "../public/shared/presets.js";
import { sablonIcerik } from "../public/shared/sablonlar.js";
import { YONLER } from "../public/shared/yonler.js";

const jev = await startJev(8795);
const gem = await startGemini(8796);
const web = await startDevServer(3015);
const B = "http://127.0.0.1:3015";
const env = (o) => Object.assign(process.env, { JEV_URL: "http://127.0.0.1:8795/v1/systemone", JEV_MODEL: "mock-jev", GEMINI_BASE: "http://127.0.0.1:8796", GEMINI_MODEL: "test-model", GEMINI_FALLBACK_MODEL: "", ...o });
const post = (body) => fetch(`${B}/api/compose`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, json: await r.json() }));

let n = 0;
const t = async (name, fn) => { await fn(); n++; console.log(`  ✓ ${name}`); };

try {
  await t("health: hangi seçicinin ayarlı olduğunu söyler, anahtarı söylemez", async () => {
    env({ JEV_API_KEY: "test-jev", GEMINI_API_KEY: "test-gemini" });
    const r = await fetch(`${B}/api/health`).then((x) => x.json());
    assert.deepEqual(r, { secici: "jev", yedek: true });
    env({ JEV_API_KEY: "", GEMINI_API_KEY: "" });
    assert.deepEqual(await fetch(`${B}/api/health`).then((x) => x.json()), { secici: null, yedek: false });
  });

  await t("compose: Jev önce yönü, sonra üç sayfanın bölümlerini, en son eleştirmeni seçer", async () => {
    env({ JEV_API_KEY: "test-jev", GEMINI_API_KEY: "test-gemini" });
    jev.requests = [];
    const { status, json } = await post({ content: PRESETS.fatura.icerik });
    assert.equal(status, 200);
    assert.equal(json.provider, "jev");
    assert.equal(json.model, "mock-jev");
    assert.equal(json.uyari, null);
    assert.equal(jev.requests.length, 3, "üç istek: yön, bölümler, eleştirmen");
    const [q1, q2, q3] = jev.requests.map((r) => r.questions);
    assert.deepEqual(Object.keys(q1), ["yon"]);
    assert.equal(Object.keys(q1.yon.criteria).length, 8);
    assert.ok(Object.keys(q2).every((k) => /^s[0-2]_\w+$/.test(k)));
    assert.deepEqual(Object.keys(q3.elestirmen.criteria), ["a", "b", "c"]);
    assert.equal(jev.requests[0].state.marka, "Defterim");
    assert.equal(json.sayfalar.length, 3);
    assert.equal(new Set(json.sayfalar.map((s) => s.yon)).size, 3, "üç farklı yön");
    assert.deepEqual(json.yon.yonler, json.sayfalar.map((s) => s.yon));
    assert.ok(json.elestirmen.secim >= 0 && json.elestirmen.secim < 3);
    for (const sf of json.sayfalar) {
      for (const [sec, p] of Object.entries(sf.picks)) {
        assert.ok(p.adaylar.includes(p.id), sec);
        assert.ok(["jev", "kural", "tek", "ritim"].includes(p.kaynak), `${sec}: ${p.kaynak}`);
      }
      assert.ok(sf.zeminler.giris && sf.ozgunluk.puan >= 0);
    }
    assert.ok(json.sayfalar.flatMap((s) => Object.values(s.picks)).filter((p) => p.kaynak === "jev").length >= 3, "seçimlerin bir kısmı Jev'den");
    assert.doesNotMatch(JSON.stringify(json), /test-jev|test-gemini/, "anahtar cevapta olmamalı");
  });

  await t("compose (garaj): Jev önce sekiz yönü, sonra seçilen yönde her bölümün parçalarını olasılığa göre sıralar", async () => {
    env({ JEV_API_KEY: "test-jev", GEMINI_API_KEY: "test-gemini" });
    jev.requests = [];
    const { icerik } = sablonIcerik({ marka: "Mavi Çizgi", sektor: "spor", baslik: "Sahaya çıkmak için hiç geç değil" });
    const { status, json } = await post({ garaj: true, sektor: "spor", content: icerik });
    assert.equal(status, 200);
    assert.equal(json.provider, "jev");
    assert.equal(jev.requests.length, 2);
    assert.equal(jev.requests[0].state.sektor, "Spor kulübü, salon ya da okul");
    assert.equal(json.yon.siralama.length, 8);
    assert.equal(json.secilen, json.yon.siralama[0].yon);
    const ol = json.yon.siralama.map((x) => x.olasilik);
    assert.deepEqual(ol, [...ol].sort((a, b) => b - a));
    for (const [sec, b] of Object.entries(json.bolumler)) {
      assert.ok(b.siralama.length >= 1, sec);
      const sorulan = b.siralama.filter((x) => x.olasilik !== null).map((x) => x.olasilik);
      assert.deepEqual(sorulan, [...sorulan].sort((a, c) => c - a), `${sec}: olasılığa göre sıralı`);
    }
    assert.ok(json.bolumler.fiyatlar && json.bolumler.rakamlar, "başta kapalı bölümler de sıralanır");
    // yön verilince yalnızca bölümler sıralanır
    jev.requests = [];
    const r2 = await post({ garaj: true, content: icerik, yon: "sakin" });
    assert.equal(r2.json.secilen, "sakin");
    assert.equal(r2.json.yon, null);
    assert.equal(jev.requests.length, 1);
    assert.match(JSON.stringify(jev.requests[0].questions), /Sakin ve zarif/);
  });

  await t("compose otomatik: ad + tek cümle → Jev sektörü, bölümleri, yönü (1. istek), grafik konusunu ve deseni (2. istek), parçaları (3. istek) seçer", async () => {
    env({ JEV_API_KEY: "test-jev", GEMINI_API_KEY: "test-gemini" });
    jev.requests = [];
    const cumle = "Samsun'da 6-14 yaş çocuklara lisanslı antrenörlerle futbol ve spor eğitimi veren kulübüz.";
    const { status, json } = await post({ otomatik: true, marka: "Mavi Çizgi Futbol Okulu", cumle });
    assert.equal(status, 200);
    assert.equal(json.provider, "jev");
    assert.equal(jev.requests.length, 3, "üç istek: karar soruları, grafik ve desen, parçalar");
    const [q1, q2, q3] = jev.requests.map((r) => r.questions);
    assert.deepEqual(Object.keys(q1).sort(), ["b_adimlar", "b_cagri", "b_fiyatlar", "b_ozellikler", "b_rakamlar", "b_sss", "sektor", "yon"]);
    assert.deepEqual(jev.requests[0].state, { marka: "Mavi Çizgi Futbol Okulu", is: cumle }, "ilk istekte yalnızca kullanıcının yazdıkları");
    assert.deepEqual(Object.keys(q2).sort(), ["desen", "grafik"]);
    assert.equal(jev.requests[1].state.yon, YONLER[json.secilen].ad, "desen seçilen yön için sorulur");
    assert.ok(Object.keys(q3).every((k) => k.startsWith("g_")));
    assert.ok(q3.g_grafik, "grafik türü de sorulur");
    assert.equal(json.otomatik.grafik.kaynak, "jev");
    assert.equal(json.icerik.grafik.konu, json.otomatik.grafik.secilen, "içerikteki grafik Jev'in konusu");
    assert.ok(json.ornekler.includes("grafik.veriler"), "grafik verisi örnek olarak işaretli");
    assert.equal(json.otomatik.desen.kaynak, "jev");
    assert.ok(Object.keys(q2.desen.criteria).includes(json.otomatik.desen.secilen));
    assert.ok(json.bolumler.grafik.siralama.length > 3, "grafik türleri sıralandı");
    assert.equal(json.otomatik.sektor.kaynak, "jev");
    assert.equal(json.otomatik.sektor.siralama.length, 10);
    assert.equal(json.otomatik.sektor.secilen, json.otomatik.sektor.siralama[0].id);
    assert.equal(json.otomatik.cumle, cumle);
    assert.deepEqual(Object.keys(json.otomatik.bolumKarar).sort(), ["adimlar", "cagri", "fiyatlar", "ozellikler", "rakamlar", "sss"]);
    assert.ok(Object.values(json.otomatik.bolumKarar).every((k) => k.kaynak === "jev" && typeof k.olasilik === "number"));
    assert.equal(json.icerik.giris.metin, cumle, "cümle giriş açıklaması");
    assert.ok(json.ornekler.includes("giris.baslik"));
    assert.equal(json.secilen, json.yon.siralama[0].yon);
    assert.equal(jev.requests[2].state.yon, YONLER[json.secilen].ad, "parçalar seçilen yön için sorulur");
    assert.ok(json.bolumler.giris && json.bolumler.ozellikler);
    // kullanıcı sektörü değiştirince sektör sorulmaz
    jev.requests = [];
    const r2 = await post({ otomatik: true, marka: "Mavi Çizgi", cumle, sektor: "egitim" });
    assert.equal(r2.json.otomatik.sektor.kaynak, "kullanici");
    assert.equal(r2.json.otomatik.sektor.secilen, "egitim");
    assert.ok(!("sektor" in jev.requests[0].questions));
    assert.equal(jev.requests[0].state.sektor, "Kurs, okul ya da özel ders");
    // kullanıcı grafik konusunu seçtiyse konu sorulmaz, desen yine sorulur
    jev.requests = [];
    const r4 = await post({ otomatik: true, marka: "Mavi Çizgi", cumle, sektor: "spor", grafik: "yas_gruplari" });
    assert.equal(r4.json.otomatik.grafik.kaynak, "kullanici");
    assert.equal(r4.json.icerik.grafik.konu, "yas_gruplari");
    assert.deepEqual(Object.keys(jev.requests[1].questions), ["desen"]);
    // geçersiz girdi
    const r3 = await post({ otomatik: true, marka: "X", cumle: "kısa" });
    assert.equal(r3.status, 400);
  });

  await t("compose: geçersiz içerik anlaşılır 400 döner", async () => {
    const r = await post({ content: { marka: "X" } });
    assert.equal(r.status, 400);
    assert.match(r.json.error, /giris\.baslik/);
    assert.equal((await post({ content: { marka: "X", giris: { baslik: "Y" }, grafik: { veriler: [{ etiket: "a", deger: 1 }, { etiket: "b", deger: -1 }] } } })).status, 400);
  });

  await t("compose: Jev çalışmazsa aynı sorular Gemini'ye sorulur", async () => {
    jev.mode = "down";
    const { status, json } = await post({ content: PRESETS.kafe.icerik });
    assert.equal(status, 200);
    assert.equal(json.provider, "gemini");
    const props = gem.lastRequest.generationConfig.responseSchema.properties;
    assert.deepEqual(Object.keys(props), ["elestirmen"], "son soru eleştirmen");
    assert.equal(json.elestirmen.secim, 2, "sahte Gemini son seçeneği seçer");
    assert.equal(json.elestirmen.kaynak, "jev", "model seçimi olarak işaretlenir");
  });

  await t("compose: hiçbir model cevap vermezse kurallarla seçilir ve uyarı yazılır", async () => {
    env({ GEMINI_API_KEY: "" });
    const { status, json } = await post({ content: PRESETS.kafe.icerik });
    assert.equal(status, 200);
    assert.equal(json.provider, null);
    assert.match(json.uyari, /kurallara göre/);
    assert.equal(json.yon.kaynak, "kural");
    assert.equal(json.sayfalar[0].yon, "zanaat", "kahveci için kural: sıcak zanaat");
    assert.ok(json.sayfalar.every((sf) => Object.values(sf.picks).every((p) => ["kural", "tek", "ritim"].includes(p.kaynak))));
    assert.match(json.sayfalar[0].picks.grafik.id, /^(grafik_cubuk|hyperui-grafik-2y)/, "uzun etiketler için yatay çubuk (Charts.css ya da Chart.js)");
    assert.equal(json.elestirmen.kaynak, "kural");
    jev.mode = "ok";
  });

  await t("tuval: kelimelerle anlaşılan istek yalnızca parça seçimi için Jev'e gider; belirsiz istekte tür de sorulur", async () => {
    env({ JEV_API_KEY: "test-jev", GEMINI_API_KEY: "" });
    const tuval = (body) => fetch(`${B}/api/tuval`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, json: await r.json() }));
    jev.requests = [];
    const r1 = await tuval({ komut: "bir menü, bir giriş ve bir grafik ekle", durum: { marka: "Moda Kahve", is: "kahve dükkânı" } });
    assert.equal(r1.status, 200);
    assert.equal(r1.json.provider, "jev");
    assert.deepEqual(r1.json.durum.bloklar.map((b) => b.bolum), ["ust", "giris", "grafik"]);
    assert.equal(jev.requests.length, 1, "anlama sorusu yok, yalnızca parça seçimi");
    assert.ok(r1.json.islemler.every((i) => i.secim && i.secim.gerekce.length));
    const g = r1.json.durum.bloklar.find((b) => b.bolum === "grafik");
    assert.equal(g.secim.kaynak, "jev");
    jev.requests = [];
    const r2 = await tuval({ komut: "ziyaretçiler bize kolayca ulaşabilsin", durum: r1.json.durum });
    assert.ok(jev.requests[0].questions.tur_0 && jev.requests[0].questions.eylem_0, "tür ve eylem Jev'e soruldu");
    assert.equal(r2.json.islemler[0].tur.kaynak, "jev");
    assert.equal(typeof r2.json.islemler[0].tur.olasilik, "number");
    // bozuk durum ve boş komut
    assert.equal((await tuval({ komut: "", durum: {} })).status, 400);
    const r3 = await tuval({ komut: "buton ekle", durum: { marka: "X", bloklar: [{ anahtar: "b1", bolum: "zararli" }, { anahtar: "b2", bolum: "butonlar", icerik: { birincil: { etiket: "A", adres: "javascript:alert(1)" } } }] } });
    assert.equal(r3.status, 200);
    assert.ok(!JSON.stringify(r3.json.durum).includes("javascript:"));
    // Jev yoksa kurallar ve uyarı
    env({ JEV_API_KEY: "", GEMINI_API_KEY: "" });
    const r4 = await tuval({ komut: "bir grafik ekle", durum: {} });
    assert.equal(r4.status, 200);
    assert.match(r4.json.uyari, /kurallara göre/);
    assert.equal(r4.json.durum.bloklar[0].secim.kaynak, "kural");
  });

  await t("compose: yöntem ve boyut sınırları", async () => {
    assert.equal((await fetch(`${B}/api/compose`)).status, 405);
    const big = { content: { ...PRESETS.fatura.icerik, giris: { baslik: "x", metin: "a".repeat(70_000) } } };
    assert.equal((await post(big)).status, 413);
    assert.equal((await fetch(`${B}/api/compose`, { method: "POST", body: "bozuk" })).status, 400);
  });
} finally {
  web.close();
  jev.close();
  gem.close();
}
console.log(`\napi: ${n} test geçti`);
