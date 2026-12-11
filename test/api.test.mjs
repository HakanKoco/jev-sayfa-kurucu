// /api/compose ve /api/health: sahte Jev ve sahte Gemini ile.
import assert from "node:assert/strict";
import { startJev, startGemini } from "./mocks.mjs";
import { startDevServer } from "../dev-server.mjs";
import { PRESETS } from "../public/shared/presets.js";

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

  await t("compose: Jev her bölüm için adaylardan birini seçer", async () => {
    env({ JEV_API_KEY: "test-jev", GEMINI_API_KEY: "test-gemini" });
    const { status, json } = await post({ content: PRESETS.fatura.icerik });
    assert.equal(status, 200);
    assert.equal(json.provider, "jev");
    assert.equal(json.model, "mock-jev");
    assert.equal(json.uyari, null);
    const sent = jev.lastRequest;
    assert.ok(Object.keys(sent.questions).every((k) => k.startsWith("bolum_")));
    assert.equal(sent.questions.bolum_grafik.type, "choice");
    assert.deepEqual(Object.keys(sent.questions.bolum_grafik.criteria), ["grafik_sutun", "grafik_cubuk", "grafik_alan"]);
    assert.equal(sent.state.marka, "Defterim");
    for (const [sec, p] of Object.entries(json.picks)) {
      assert.ok(p.adaylar.includes(p.id), sec);
      if (p.adaylar.length > 1) {
        assert.ok(p.kaynak === "jev" || (p.kaynak === "kural" && p.guven < 0.4), `${sec}: ${p.kaynak} ${p.guven}`);
        assert.ok(p.olasiliklar && Math.abs(Object.values(p.olasiliklar).reduce((a, b) => a + b, 0) - 1) < 0.01, `${sec}: olasılıklar`);
      } else assert.equal(p.kaynak, "tek");
    }
    assert.ok(Object.values(json.picks).filter((p) => p.kaynak === "jev").length >= 3, "seçimlerin çoğu Jev'den");
    assert.doesNotMatch(JSON.stringify(json), /test-jev|test-gemini/, "anahtar cevapta olmamalı");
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
    assert.deepEqual(props.bolum_cagri.enum.sort(), ["cagri_gorsel", "cagri_kart"]);
    assert.equal(json.picks.cagri.id, "cagri_kart", "sahte Gemini son seçeneği seçer");
    assert.equal(json.picks.cagri.kaynak, "jev", "model seçimi olarak işaretlenir");
  });

  await t("compose: hiçbir model cevap vermezse kurallarla seçilir ve uyarı yazılır", async () => {
    env({ GEMINI_API_KEY: "" });
    const { status, json } = await post({ content: PRESETS.kafe.icerik });
    assert.equal(status, 200);
    assert.equal(json.provider, null);
    assert.match(json.uyari, /kurallara göre/);
    assert.ok(Object.values(json.picks).every((p) => p.kaynak === "kural" || p.kaynak === "tek"));
    assert.equal(json.picks.grafik.id, "grafik_cubuk");
    jev.mode = "ok";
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
