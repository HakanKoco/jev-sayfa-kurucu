// Jev Sayfa Kurucu istemcisi.
// Akış: form → içerik → /api/compose (Jev tasarım yönünü ve bölüm bileşenlerini seçer, üç aday sayfadan birini
// eleştirmen olarak önerir) → bileşenler içerikle doldurulur, yön uygulanır → önizleme, elle değiştirme, HTML indirme.
import { PRESETS } from "/shared/presets.js";
import { validateContent, SECTION_LABEL, ContentError } from "/shared/content.js";
import { byId, tarif, kisaListe, sayfaKur, hazirla, MIN_GUVEN } from "/shared/secim.js";
import { YONLER, YON_ADLARI } from "/shared/yonler.js";
import { buildPage } from "/shared/render.js";

const $ = (id) => document.getElementById(id);
const KEY = "jev-sayfa-kurucu-v1";

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "style") el.style.cssText = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "value") el.value = v;
    else if (k in el && typeof v !== "string") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}

// ---------------------------------------------------------------- form şeması
const L = (k, label, extra = {}) => ({ k, label, type: "link", ...extra });
const T = (k, label, extra = {}) => ({ k, label, type: "text", ...extra });
const A = (k, label, extra = {}) => ({ k, label, type: "area", ...extra });
const LINKS = (k, label, item, max) => ({ k, label, type: "list", item, max, fields: [T("etiket", "Metin"), T("adres", "Adres", { ph: "#bolum, /sayfa ya da https://…" })], compact: true });

const FORM = [
  { key: "marka", title: "Marka ve menü", fixed: true, root: true, fields: [
    T("marka", "Site adı", { req: true, ph: "Örn. Köşe Kahve" }),
    { k: "renkOzel", label: "Kendi marka rengimi kullan", type: "check" },
    { k: "renk", label: "Marka rengi", type: "color", hint: "Kutu işaretli değilse rengi, seçilen tasarım yönü belirler." },
    LINKS("menu", "Menü bağlantıları", "Bağlantı", 7),
    L("dugme", "Menüdeki düğme", { opt: true }),
  ] },
  { key: "giris", title: "Giriş", fixed: true, fields: [
    T("baslik", "Ana başlık", { req: true, ph: "Örn. Mahallenin kahvesi" }),
    T("vurgu", "Başlıkta vurgulanacak kısım", { opt: true, hint: "Başlıkta aynen geçmeli; bazı bileşenler bu kısmı renkli gösterir." }),
    A("metin", "Açıklama", { opt: true }),
    L("birincil", "Ana düğme", { opt: true }),
    L("ikincil", "İkinci düğme", { opt: true }),
    T("gorsel", "Görsel adresi", { opt: true, ph: "https://…", hint: "Görsel verirsen yalnızca görsel gösterebilen bileşenler aday olur." }),
    T("gorsel_aciklama", "Görselin açıklaması", { opt: true, hint: "Ekran okuyucular için; Jev de görselin ne olduğunu buradan anlar." }),
  ] },
  { key: "ozellikler", title: "Özellikler", fields: [
    T("baslik", "Bölüm başlığı", { opt: true }), A("metin", "Giriş metni", { opt: true, rows: 2 }),
    { k: "liste", label: "Özellikler", type: "list", item: "Özellik", max: 8, fields: [T("baslik", "Başlık"), A("metin", "Açıklama", { rows: 2 })] },
  ] },
  { key: "adimlar", title: "Adımlar", fields: [
    T("baslik", "Bölüm başlığı", { opt: true }), A("metin", "Giriş metni", { opt: true, rows: 2 }),
    { k: "liste", label: "Adımlar", type: "list", item: "Adım", max: 6, fields: [T("baslik", "Başlık"), A("metin", "Açıklama", { rows: 2 })] },
  ] },
  { key: "rakamlar", title: "Rakamlar", fields: [
    T("baslik", "Bölüm başlığı", { opt: true }), A("metin", "Giriş metni", { opt: true, rows: 2 }),
    { k: "liste", label: "Rakamlar", type: "list", item: "Rakam", max: 4, compact: true, fields: [T("deger", "Değer", { ph: "4.200" }), T("etiket", "Etiket", { ph: "işletme" })] },
  ] },
  { key: "grafik", title: "Grafik", fields: [
    T("baslik", "Grafik başlığı", { opt: true }), A("metin", "Açıklama", { opt: true, rows: 2 }),
    T("birim", "Birim", { opt: true, ph: "Örn. adet, TL, bin" }),
    { k: "veriler", label: "Veriler", type: "list", item: "Değer", max: 12, compact: true, fields: [T("etiket", "Etiket", { ph: "Ocak" }), T("deger", "Değer", { ph: "120", inputmode: "decimal" })],
      hint: "Etiketler ay ya da yılsa Jev genelde alan grafiğini, uzun adlarda yatay çubukları seçer." },
  ] },
  { key: "galeri", title: "Galeri", fields: [
    T("baslik", "Bölüm başlığı", { opt: true }), A("metin", "Giriş metni", { opt: true, rows: 2 }),
    { k: "liste", label: "Fotoğraflar", type: "list", item: "Fotoğraf", max: 12, compact: true, fields: [T("gorsel", "Görsel adresi", { ph: "https://…" }), T("aciklama", "Açıklama", { ph: "Ne görünüyor?" })] },
  ] },
  { key: "yorumlar", title: "Yorumlar", fields: [
    T("baslik", "Bölüm başlığı", { opt: true }), A("metin", "Giriş metni", { opt: true, rows: 2 }),
    { k: "liste", label: "Yorumlar", type: "list", item: "Yorum", max: 6, hint: "Yalnızca gerçek müşteri yorumlarını, izinleriyle ekle.", fields: [A("alinti", "Yorum", { rows: 2 }), T("ad", "Ad"), T("unvan", "Unvan ya da şehir", { opt: true }), T("gorsel", "Fotoğraf adresi", { opt: true, ph: "https://…" })] },
  ] },
  { key: "ekip", title: "Ekip", fields: [
    T("baslik", "Bölüm başlığı", { opt: true }), A("metin", "Giriş metni", { opt: true, rows: 2 }),
    { k: "liste", label: "Kişiler", type: "list", item: "Kişi", max: 8, fields: [T("ad", "Ad"), T("unvan", "Görev", { opt: true }), A("metin", "Kısa tanıtım", { opt: true, rows: 2 }), T("gorsel", "Fotoğraf adresi", { opt: true, ph: "https://…" })] },
  ] },
  { key: "fiyatlar", title: "Fiyatlar", fields: [
    T("baslik", "Bölüm başlığı", { opt: true }), A("metin", "Giriş metni", { opt: true, rows: 2 }),
    { k: "liste", label: "Paketler", type: "list", item: "Paket", max: 4, fields: [
      T("ad", "Paket adı"), T("fiyat", "Fiyat", { ph: "Örn. 199 TL" }), T("donem", "Dönem", { opt: true, ph: "Örn. /ay" }),
      A("aciklama", "Kısa açıklama", { opt: true, rows: 2 }),
      { k: "ozellikler", label: "Pakete dahil olanlar", type: "lines", hint: "Her satıra bir madde." },
      { k: "one_cikan", label: "Bu paketi öne çıkar", type: "check" },
      L("dugme", "Düğme", { opt: true }),
    ] },
  ] },
  { key: "sss", title: "Sık sorulanlar", fields: [
    T("baslik", "Bölüm başlığı", { opt: true }),
    { k: "liste", label: "Sorular", type: "list", item: "Soru", max: 10, fields: [T("soru", "Soru"), A("cevap", "Cevap", { rows: 2 })] },
  ] },
  { key: "cagri", title: "Çağrı", fields: [
    T("baslik", "Başlık", { req: true }), A("metin", "Açıklama", { opt: true, rows: 2 }),
    L("birincil", "Ana düğme", { opt: true }), L("ikincil", "İkinci düğme", { opt: true }),
    T("not", "Düğmenin altındaki not", { opt: true }),
    T("gorsel", "Görsel adresi", { opt: true, ph: "https://…" }), T("gorsel_aciklama", "Görselin açıklaması", { opt: true }),
  ] },
  { key: "alt", title: "Alt bilgi", fixed: true, fields: [
    T("metin", "Telif satırı", { opt: true, ph: "Boş bırakırsan: © yıl ve site adı" }),
    LINKS("baglantilar", "Bağlantılar", "Bağlantı", 10),
    T("adres", "Adres", { opt: true }), T("saatler", "Çalışma saatleri", { opt: true }), T("eposta", "E-posta", { opt: true }),
  ] },
];

const BLANK = {
  ozellikler: () => ({ baslik: "", metin: "", liste: [{ baslik: "", metin: "" }, { baslik: "", metin: "" }, { baslik: "", metin: "" }] }),
  adimlar: () => ({ baslik: "Nasıl çalışır?", metin: "", liste: [{ baslik: "", metin: "" }, { baslik: "", metin: "" }, { baslik: "", metin: "" }] }),
  rakamlar: () => ({ baslik: "", metin: "", liste: [{ deger: "", etiket: "" }, { deger: "", etiket: "" }, { deger: "", etiket: "" }] }),
  grafik: () => ({ baslik: "", metin: "", birim: "", veriler: [{ etiket: "", deger: "" }, { etiket: "", deger: "" }, { etiket: "", deger: "" }] }),
  fiyatlar: () => ({ baslik: "Fiyatlar", metin: "", liste: [{ ad: "", fiyat: "", donem: "", aciklama: "", ozellikler: [], one_cikan: false, dugme: null }, { ad: "", fiyat: "", donem: "", aciklama: "", ozellikler: [], one_cikan: true, dugme: null }] }),
  sss: () => ({ baslik: "Sık sorulanlar", liste: [{ soru: "", cevap: "" }, { soru: "", cevap: "" }, { soru: "", cevap: "" }] }),
  cagri: () => ({ baslik: "", metin: "", birincil: null, ikincil: null, not: "", gorsel: "", gorsel_aciklama: "" }),
  galeri: () => ({ baslik: "", metin: "", liste: [{ gorsel: "", aciklama: "" }, { gorsel: "", aciklama: "" }, { gorsel: "", aciklama: "" }] }),
  yorumlar: () => ({ baslik: "", metin: "", liste: [{ alinti: "", ad: "", unvan: "", gorsel: "" }, { alinti: "", ad: "", unvan: "", gorsel: "" }] }),
  ekip: () => ({ baslik: "Ekip", metin: "", liste: [{ ad: "", unvan: "", metin: "", gorsel: "" }, { ad: "", unvan: "", metin: "", gorsel: "" }, { ad: "", unvan: "", metin: "", gorsel: "" }] }),
};
const blankItem = (fields) => Object.fromEntries(fields.map((f) => [f.k, f.type === "lines" ? [] : f.type === "check" ? false : f.type === "link" ? null : ""]));
const EMPTY = () => ({ marka: "", renkOzel: false, renk: "#2b44b8", menu: [], dugme: null, giris: { baslik: "", vurgu: "", metin: "", birincil: null, ikincil: null, gorsel: "", gorsel_aciklama: "" }, alt: { metin: "", baglantilar: [], adres: "", saatler: "", eposta: "" } });

// ---------------------------------------------------------------- durum
const state = {
  draft: null, preset: "kafe", stash: {}, custom: null, builtJson: "",
  content: null, sayfalar: null, aktif: 0, elestirmen: null, yon: null, eksik: [], provider: null, model: null, uyari: null,
  html: "", css: null, busy: false, device: "masaustu",
};
const clone = (o) => JSON.parse(JSON.stringify(o));

function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ preset: state.preset, custom: state.custom })); } catch { /* gizli mod */ }
}
function restore() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!s) return false;
    state.custom = s.custom || null;
    if (s.preset === "kendi" && s.custom) { state.preset = "kendi"; state.draft = clone(s.custom); return true; }
    if (PRESETS[s.preset]) { state.preset = s.preset; state.draft = clone(PRESETS[s.preset].icerik); return true; }
  } catch { /* yok say */ }
  return false;
}

// ---------------------------------------------------------------- form çizimi
let uid = 0;
const fid = () => `f${++uid}`;
const getIn = (obj, path) => path.reduce((o, k) => (o == null ? undefined : o[k]), obj);
function setIn(obj, path, value) {
  let o = obj;
  for (let i = 0; i < path.length - 1; i++) {
    if (o[path[i]] == null || typeof o[path[i]] !== "object") o[path[i]] = typeof path[i + 1] === "number" ? [] : {};
    o = o[path[i]];
  }
  o[path.at(-1)] = value;
}

function onEdit() {
  state.preset = "kendi";
  state.custom = clone(state.draft);
  $("preset").value = "kendi";
  save();
  markDirty();
}
function markDirty() {
  const dirty = state.builtJson && JSON.stringify(state.draft) !== state.builtJson;
  $("dirty").textContent = dirty ? "Değişiklikler önizlemeye henüz yansımadı." : "";
}

const optTag = (f) => (f.opt ? h("span", { class: "opt" }, " (isteğe bağlı)") : null);

function fieldEl(f, path) {
  const id = fid();
  const val = getIn(state.draft, path);
  const hint = f.hint ? h("p", { class: "hint", id: `${id}-h` }, f.hint) : null;
  const common = { id, "aria-describedby": hint ? `${id}-h` : null, placeholder: f.ph || null };
  switch (f.type) {
    case "text":
      return h("div", { class: "f" }, h("label", { for: id }, f.label, optTag(f)),
        h("input", { ...common, type: "text", value: val ?? "", inputmode: f.inputmode || null, required: f.req || null,
          oninput: (e) => { setIn(state.draft, path, e.target.value); onEdit(); } }), hint);
    case "area":
      return h("div", { class: "f" }, h("label", { for: id }, f.label, optTag(f)),
        h("textarea", { ...common, rows: f.rows || 3, value: val ?? "", oninput: (e) => { setIn(state.draft, path, e.target.value); onEdit(); } }), hint);
    case "lines":
      return h("div", { class: "f" }, h("label", { for: id }, f.label),
        h("textarea", { ...common, rows: 3, value: (val || []).join("\n"), oninput: (e) => { setIn(state.draft, path, e.target.value.split("\n").map((s) => s.trim()).filter(Boolean)); onEdit(); } }), hint);
    case "check":
      return h("label", { class: "check" }, h("input", { type: "checkbox", checked: Boolean(val), onchange: (e) => { setIn(state.draft, path, e.target.checked); onEdit(); } }), f.label);
    case "color": {
      const text = h("input", { type: "text", id: `${id}-t`, value: val || "#2b44b8", "aria-label": `${f.label}, onaltılık kod`, pattern: "#[0-9a-fA-F]{6}", maxlength: 7 });
      const pick = h("input", { type: "color", id, value: /^#[0-9a-f]{6}$/i.test(val || "") ? val : "#2b44b8" });
      pick.addEventListener("input", () => { text.value = pick.value; setIn(state.draft, path, pick.value); onEdit(); });
      text.addEventListener("input", () => { if (/^#[0-9a-f]{6}$/i.test(text.value)) { pick.value = text.value; setIn(state.draft, path, text.value.toLowerCase()); onEdit(); } });
      return h("div", { class: "f" }, h("label", { for: id }, f.label), h("div", { class: "color" }, pick, text), hint);
    }
    case "link": {
      const l = val || {};
      const upd = (k) => (e) => {
        const cur = getIn(state.draft, path) || { etiket: "", adres: "" };
        setIn(state.draft, path, { ...cur, [k]: e.target.value });
        onEdit();
      };
      const a = fid();
      return h("div", { class: "f", role: "group", "aria-labelledby": `${id}-l` },
        h("span", { class: "lab", id: `${id}-l` }, f.label, optTag(f)),
        h("div", { class: "pair" },
          h("input", { type: "text", id, value: l.etiket || "", placeholder: "Düğme metni", "aria-label": `${f.label}: metin`, oninput: upd("etiket") }),
          h("input", { type: "text", id: a, value: l.adres || "", placeholder: "Adres", "aria-label": `${f.label}: adres`, oninput: upd("adres") })),
        hint);
    }
    case "list":
      return listEl(f, path);
    default:
      return null;
  }
}

function listEl(f, path) {
  const wrap = h("div", { class: "f" });
  const draw = () => {
    const items = getIn(state.draft, path) || [];
    const lid = fid();
    wrap.replaceChildren(...[
      h("span", { class: "lab", id: lid }, f.label),
      f.hint ? h("p", { class: "hint" }, f.hint) : null,
      h("div", { class: "items", role: "list", "aria-labelledby": lid }, items.map((_, i) =>
        h("div", { class: "item", role: "listitem" },
          h("div", { class: "itemhead" }, h("b", {}, `${f.item} ${i + 1}`),
            h("button", { type: "button", class: "btn link", "aria-label": `${f.item} ${i + 1}: kaldır`, onclick: () => { items.splice(i, 1); onEdit(); draw(); } }, "Kaldır")),
          f.compact
            ? h("div", { class: "pair" }, f.fields.map((sf) => {
              const id = fid();
              const p = [...path, i, sf.k];
              return h("input", { type: "text", id, value: getIn(state.draft, p) ?? "", placeholder: sf.ph || sf.label, inputmode: sf.inputmode || null, "aria-label": `${f.item} ${i + 1}: ${sf.label}`,
                oninput: (e) => { setIn(state.draft, p, e.target.value); onEdit(); } });
            }))
            : f.fields.map((sf) => fieldEl(sf, [...path, i, sf.k]))))),
      items.length < f.max
        ? h("button", { type: "button", class: "btn ghost add", onclick: () => {
          if (!Array.isArray(getIn(state.draft, path))) setIn(state.draft, path, []);
          getIn(state.draft, path).push(blankItem(f.fields));
          onEdit();
          draw();
          wrap.querySelector(".item:last-child input, .item:last-child textarea")?.focus();
        } }, `${f.item} ekle`)
        : h("p", { class: "hint" }, `En fazla ${f.max} ${f.item.toLocaleLowerCase("tr")}.`),
    ].filter(Boolean));
  };
  draw();
  return wrap;
}

function sectionEl(s, open) {
  const present = s.fixed || state.draft[s.key] != null;
  const det = h("details", { class: `sec${present ? "" : " off"}`, open: open || null, "data-sec": s.key });
  const stateTxt = h("span", { class: "state" }, s.fixed ? "" : present ? "sayfada" : "eklenmedi");
  const body = h("div", { class: "body", hidden: !present || null });
  const fill = () => body.replaceChildren(...s.fields.map((f) => fieldEl(f, s.root ? [f.k] : [s.key, f.k])));
  if (present) fill();
  det.append(h("summary", {}, h("h2", {}, s.title), stateTxt));
  if (!s.fixed) {
    const box = h("input", { type: "checkbox", checked: present, id: fid(), onchange: (e) => {
      if (e.target.checked) state.draft[s.key] = state.stash[s.key] || BLANK[s.key]();
      else { state.stash[s.key] = state.draft[s.key]; state.draft[s.key] = null; }
      const on = e.target.checked;
      det.classList.toggle("off", !on);
      stateTxt.textContent = on ? "sayfada" : "eklenmedi";
      body.hidden = !on;
      if (on) fill();
      onEdit();
    } });
    det.append(h("label", { class: "include" }, box, "Bu bölüm sayfada olsun"));
  }
  det.append(body);
  return det;
}

function renderForm() {
  const openNow = new Set([...document.querySelectorAll("#form details[open]")].map((d) => d.dataset.sec));
  const first = !openNow.size;
  $("form").replaceChildren(
    h("div", { id: "formErr", role: "alert" }),
    ...FORM.map((s) => sectionEl(s, first ? ["marka", "giris"].includes(s.key) : openNow.has(s.key))),
  );
}

function renderPresets() {
  const sel = $("preset");
  sel.replaceChildren(
    ...Object.entries(PRESETS).map(([k, p]) => h("option", { value: k }, p.ad)),
    h("option", { value: "kendi", disabled: !state.custom || null }, "Kendi içeriğim"),
    h("option", { value: "bos" }, "Boş sayfa"),
  );
  sel.value = state.preset;
}

function usePreset(key) {
  state.stash = {};
  if (key === "kendi") state.draft = clone(state.custom || EMPTY());
  else if (key === "bos") { state.draft = EMPTY(); state.custom = clone(state.draft); key = "kendi"; }
  else state.draft = clone(PRESETS[key].icerik);
  state.preset = key;
  save();
  renderPresets();
  renderForm();
}

// ---------------------------------------------------------------- doğrulama
function readContent() {
  $("formErr").replaceChildren();
  try {
    // Formda kutu ne gösteriyorsa o olur: işaretli değilse (ya da örnekte hiç yoksa) rengi tasarım yönü belirler
    return validateContent({ ...state.draft, renkOzel: state.draft.renkOzel === true });
  } catch (e) {
    if (!(e instanceof ContentError)) throw e;
    $("formErr").replaceChildren(h("div", { class: "notice err" }, e.message.replace(/"giris\.baslik" alanı/, "Giriş bölümündeki ana başlık").replace(/"marka" alanı/, "Site adı")));
    setTab("icerik");
    $("formErr").scrollIntoView({ block: "nearest" });
    return null;
  }
}

// ---------------------------------------------------------------- sunucu
async function compose(content) {
  const res = await fetch("/api/compose", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content }) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Sunucu hatası (HTTP ${res.status}).`);
  return json;
}
async function loadCss() {
  if (!state.css) {
    const [tailwind, charts] = await Promise.all(["/bilesen/bilesenler.css", "/bilesen/charts/charts.min.css"].map((u) => fetch(u).then((r) => (r.ok ? r.text() : ""))));
    state.css = { tailwind, charts };
  }
  return state.css;
}

// ---------------------------------------------------------------- seçimler: üç aday sayfa ve bölümler
const pct = (v) => `%${Math.round(v * 100)}`;
const harf = (i) => String.fromCharCode(65 + i);
const aktif = () => state.sayfalar[state.aktif];
function who() {
  return state.provider === "gemini" ? "Yedek model (Gemini)" : "Jev";
}
function howText(p) {
  const probs = p.olasiliklar && Object.keys(p.olasiliklar).length > 1;
  if (p.kaynak === "jev") return `${who()} seçti${!probs && p.guven != null ? `, güven ${pct(p.guven)}` : ""}`;
  if (p.kaynak === "elle") return "Sen seçtin";
  if (p.kaynak === "tek") return "Tek uygun aday";
  if (p.kaynak === "ritim") return "Ritim kuralı değiştirdi";
  if (p.kaynak === "kural-yon") return "Yön değişince kurala göre";
  // eşiğin hemen altındaki güven yuvarlanınca eşikle aynı görünmesin (0,398 → %39)
  return p.guven != null ? `Kurala göre (Jev'in güveni %${Math.floor(p.guven * 100)}, eşik %${Math.round(MIN_GUVEN * 100)})` : "Kurala göre";
}

function sayfaKarti(sf, i) {
  const y = YONLER[sf.yon];
  const el = state.elestirmen;
  const onerilen = el && el.secim === i && !sf.elle;
  // yönü elle değişen sayfanın eleştirmen olasılığı artık o sayfaya ait değil
  const p = sf.elle ? null : el?.olasiliklar?.[String.fromCharCode(97 + i)];
  return h("button", { type: "button", class: "aday", role: "radio", "aria-checked": String(i === state.aktif), onclick: () => sayfaSec(i) },
    h("span", { class: "aday-harf", "aria-hidden": "true" }, harf(i)),
    h("span", { class: "aday-govde" },
      h("b", {}, y.ad, onerilen ? h("span", { class: "rozet" }, el.kaynak === "jev" ? `${who()} önerisi` : "Önerilen") : null),
      h("small", {}, `${y.font.baslik} ve ${y.font.govde}`),
      h("small", {}, `Özgünlük ${sf.ozgunluk.puan}/100${p != null ? `, eleştirmen ${pct(p)}` : sf.elle ? ", yönü sen değiştirdin" : ""}`)),
  );
}

const kisaKaynak = (k) => k.replace(/^src\/(components\/oxbow\/marketing\/|app\/components\/|blocks\/)?/, "").replace(/^(public\/tailwindBrightSections\/|components\/|marketing\/|to-review\/)/, "").replace(/\.(astro|html|js)(#\d+)?$/, "");

function pickItem(sec, p) {
  const probs = p.olasiliklar || {};
  const hasProbs = Object.keys(probs).length > 1;
  const order = hasProbs ? [...p.adaylar].sort((a, b) => (probs[b] ?? 0) - (probs[a] ?? 0)) : p.adaylar;
  const single = p.adaylar.length === 1;
  return h("li", { "data-sec": sec },
    h("div", { class: "head" },
      h("h3", {}, h("button", { type: "button", title: "Önizlemede bu bölüme git", onclick: () => scrollPreview(sec, true) }, SECTION_LABEL[sec])),
      h("span", { class: `how ${p.kaynak}` }, howText(p))),
    h("div", { class: "cands", role: "radiogroup", "aria-label": `${SECTION_LABEL[sec]} için aday bileşenler` },
      order.map((id) => {
        const c = byId[id];
        const v = probs[id];
        const on = id === p.id;
        return h("button", { type: "button", class: `cand${single ? " single" : ""}`, role: "radio", "aria-checked": String(on), tabindex: on ? "0" : "-1",
          onclick: single || on ? null : () => choose(sec, id), onkeydown: (e) => radioKeys(e, sec, order) },
          h("span", { class: "nm" }, tarif(c), h("small", {}, `${c.kutuphane}, ${kisaKaynak(c.kaynak)}`)),
          hasProbs ? h("span", { class: "pb", "aria-hidden": "true" }, h("i", { style: `width:${Math.round((v ?? 0) * 100)}%` })) : h("span"),
          h("span", { class: "pv" }, hasProbs && v != null ? pct(v) : ""));
      })),
    p.uygun != null
      ? h("details", { class: "out" },
        h("summary", {}, `Havuzdaki ${p.toplam} bileşenden ${p.uygun} tanesi uygun; en iyi ${p.adaylar.length} tanesi soruldu`),
        p.elenen?.length
          ? h("ul", {}, p.elenen.slice(0, 8).map((x) => h("li", {}, `${byId[x.id] ? tarif(byId[x.id]) : x.id}: ${x.neden}`)), p.elenen.length > 8 ? h("li", {}, `ve ${p.elenen.length - 8} bileşen daha`) : null)
          : null)
      : null,
  );
}
function radioKeys(e, sec, order) {
  if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
  e.preventDefault();
  const i = order.indexOf(aktif().picks[sec].id);
  const next = order[(i + (e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : order.length - 1)) % order.length];
  if (order.length > 1) choose(sec, next, true);
}
async function choose(sec, id, keepFocus = false) {
  const sf = aktif();
  sf.picks[sec] = { ...sf.picks[sec], id, kaynak: "elle" };
  renderPicks();
  if (keepFocus) document.querySelector(`#picks li[data-sec="${sec}"] .cand[aria-checked="true"]`)?.focus();
  await preview();
  scrollPreview(sec);
}
async function sayfaSec(i) {
  state.aktif = i;
  renderPicks();
  document.querySelector(`#picks .aday[aria-checked="true"]`)?.focus();
  await preview();
}
/** Etkin sayfanın tasarım yönünü elle değiştirir: bileşenler o yöne göre kuralla yeniden seçilir */
async function yonDegistir(yon) {
  const { s, secs } = hazirla(state.content);
  const L = Object.fromEntries(secs.map((sec) => [sec, kisaListe(sec, yon, state.content, s)]).filter(([, l]) => l.adaylar.length));
  const sf = sayfaKur(0, yon, state.content, s, [L], {});
  Object.values(sf.picks).forEach((p) => { if (p.kaynak === "kural") p.kaynak = "kural-yon"; });
  sf.elle = true; // yönü kullanıcı değiştirdi: artık Jev'in önerdiği sayfa değil
  state.sayfalar[state.aktif] = sf;
  renderPicks();
  await preview();
}

function renderPicks() {
  if (!state.sayfalar) return;
  const sf = aktif();
  const y = YONLER[sf.yon];
  const prov = state.provider === "jev" ? `Jev (${state.model || "System One"})` : state.provider === "gemini" ? `yedek model Gemini (${state.model})` : null;
  $("pickCount").textContent = String(state.sayfalar.length);
  const yonSec = h("select", { id: "yonSec", onchange: (e) => yonDegistir(e.target.value) },
    YON_ADLARI.map((k) => h("option", { value: k, selected: k === sf.yon || null }, YONLER[k].ad)));
  $("picks").replaceChildren(...[
    state.uyari && h("div", { class: "notice warn" }, state.uyari),
    state.eksik?.length ? h("div", { class: "notice warn" }, `Uygun bileşen bulunamadığı için sayfaya girmeyen bölüm: ${state.eksik.join(", ")}.`) : null,
    h("p", { class: "summary" }, prov
      ? [h("b", {}, prov), " önce içeriğe göre bir tasarım yönü, sonra her yön için bölüm bileşenlerini seçti ve eleştirmen olarak üç aday sayfadan birini önerdi. Model metin yazmaz; yalnızca kodun hazırladığı adaylar arasından seçer."]
      : "Model şu an cevap vermediği için yön ve bileşenler kurallara göre seçildi."),
    h("div", { class: "adaylar", role: "radiogroup", "aria-label": "Aday sayfalar" }, state.sayfalar.map(sayfaKarti)),
    h("div", { class: "yon" },
      h("p", { class: "yon-ozet" }, h("b", {}, `${harf(state.aktif)} sayfası: ${y.ad}. `), y.kisa),
      h("label", { class: "yon-degis", for: "yonSec" }, "Tasarım yönünü değiştir"),
      yonSec,
      sf.ozgunluk.nedenler.length ? h("p", { class: "hint" }, `Özgünlük notları: ${sf.ozgunluk.nedenler.join("; ")}.`) : null,
      sf.notlar?.length ? h("p", { class: "hint" }, `${sf.notlar.join(". ")}.`) : null),
    h("ol", { class: "cat" }, Object.entries(sf.picks).map(([sec, p]) => pickItem(sec, p))),
  ].filter(Boolean));
  const el = state.elestirmen;
  const not = sf.elle ? " (yönü sen değiştirdin)" : el?.secim === state.aktif ? ` (${el.kaynak === "jev" ? who() : "kural"} önerisi)` : "";
  $("who").textContent = `${harf(state.aktif)} sayfası, ${y.ad}${not}`;
}

// ---------------------------------------------------------------- önizleme
async function preview() {
  const sf = aktif();
  let r = await buildPage("", state.content, sf, await loadCss());
  // Bir bölüm bu içerikle doldurulamadıysa sıradaki adaya geç (en fazla iki deneme)
  for (let deneme = 0; deneme < 2 && Object.keys(r.sorunlar).length; deneme++) {
    for (const sec of Object.keys(r.sorunlar)) {
      const p = sf.picks[sec];
      const denenen = [...(p.denenen || []), p.id];
      const yeni = p.adaylar.find((id) => !denenen.includes(id));
      if (yeni) sf.picks[sec] = { ...p, id: yeni, kaynak: "kural", denenen };
    }
    r = await buildPage("", state.content, sf, await loadCss());
    renderPicks();
  }
  state.html = r.html;
  $("frame").addEventListener("load", () => { document.body.dataset.onizleme = String(Number(document.body.dataset.onizleme || 0) + 1); }, { once: true });
  $("frame").srcdoc = state.html;
  $("frameBox").hidden = false;
  $("frameEmpty").hidden = true;
  $("download").disabled = false;
  $("open").disabled = false;
  layoutFrame();
}
function scrollPreview(sec, showTab = false) {
  const go = () => $("frame").contentDocument?.getElementById(sec)?.scrollIntoView({ block: "start" });
  if ($("frame").contentDocument?.readyState === "complete") go();
  else $("frame").addEventListener("load", go, { once: true });
  if (showTab && matchMedia("(max-width: 960px)").matches) setTab("onizleme");
}
function layoutFrame() {
  const vp = $("viewport");
  const box = $("frameBox");
  const W = vp.clientWidth - 32;
  const H = vp.clientHeight - 32;
  if (W <= 0 || H <= 0) return;
  const [base, maxH] = state.device === "mobil" ? [390, 844] : [1280, 820];
  const scale = Math.min(1, W / base);
  box.style.width = `${base}px`;
  // Çerçeve gerçek bir ekran kadar yüksek olur: "h-screen" kullanan bileşenler önizlemede de gerçekteki gibi görünür
  box.style.height = `${Math.min(maxH, Math.floor(H / scale))}px`;
  box.style.transform = `scale(${scale})`;
  box.style.left = `${16 + Math.max(0, (W - base * scale) / 2)}px`;
}
new ResizeObserver(layoutFrame).observe($("viewport"));

/**
 * Kullanılmayan CSS'i atar: önizleme belgesindeki ilk <style> (Tailwind) kurallarından yalnızca sayfadaki bir öğeyle
 * eşleşenleri tutar. @layer/@media gibi grup kuralları içleri süzülerek korunur. Hata olursa CSS'e dokunmaz.
 */
function kucult(html) {
  try {
    const doc = $("frame").contentDocument;
    const style = doc && doc.querySelector("style");
    if (!style || !style.sheet) return html;
    const eslesir = (sel) => sel.split(",").some((x) => {
      const t = x.replace(/::?[a-z-]+(\([^)]*\))?/gi, "").trim();
      if (!t || t === "*" || /^(html|body|:root)$/.test(t)) return true;
      try { return Boolean(doc.querySelector(t)); } catch { return true; }
    });
    const yaz = (rule) => {
      if (rule.selectorText != null) return eslesir(rule.selectorText) ? rule.cssText : "";
      if (rule.cssRules && !/^@(-webkit-)?keyframes/.test(rule.cssText)) {
        const ic = [...rule.cssRules].map(yaz).join("");
        if (!ic) return /^@layer [^{]+;/.test(rule.cssText) ? rule.cssText : "";
        return `${rule.cssText.slice(0, rule.cssText.indexOf("{"))}{${ic}}`;
      }
      return rule.cssText;
    };
    const css = [...style.sheet.cssRules].map(yaz).join("\n");
    const i = html.indexOf("<style>");
    const j = html.indexOf("</style>", i);
    return i < 0 || j < 0 ? html : `${html.slice(0, i)}<style>${css}${html.slice(j)}`;
  } catch {
    return html;
  }
}
function absolutized(html) {
  // İndirilen dosyada site içi görseller çalışsın diye mutlak adrese çevir
  return html.replace(/(src|href)="\/(?!\/)/g, `$1="${location.origin}/`).replace(/url\(&quot;\/(?!\/)/g, `url(&quot;${location.origin}/`);
}
const TR = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
const fileName = () => `${(state.content.marka || "sayfa").toLocaleLowerCase("tr").replace(/[çğıöşü]/g, (c) => TR[c]).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "sayfa"}-ana-sayfa.html`;
function download() {
  const a = h("a", { href: URL.createObjectURL(new Blob([absolutized(kucult(state.html))], { type: "text/html;charset=utf-8" })), download: fileName() });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function openTab() {
  window.open(URL.createObjectURL(new Blob([absolutized(kucult(state.html))], { type: "text/html;charset=utf-8" })), "_blank", "noopener");
}

// ---------------------------------------------------------------- sekmeler
function setTab(tab) {
  $("calisma").dataset.tab = tab;
  for (const [t, id] of [["icerik", "t-icerik"], ["secim", "t-secim"], ["onizleme", "t-onizleme"]]) $(id).setAttribute("aria-selected", String(t === tab));
  layoutFrame();
}
$("t-icerik").addEventListener("click", () => setTab("icerik"));
$("t-secim").addEventListener("click", () => setTab("secim"));
$("t-onizleme").addEventListener("click", () => setTab("onizleme"));

// ---------------------------------------------------------------- akış
async function build({ show = true } = {}) {
  if (state.busy) return;
  const content = readContent();
  if (!content) return;
  state.busy = true;
  $("build").disabled = true;
  $("build").replaceChildren(h("span", { class: "spin", "aria-hidden": "true" }), "Jev seçiyor");
  $("picks").replaceChildren(h("p", { class: "empty" }, h("span", { class: "spin", "aria-hidden": "true" }), "Jev içeriği okuyup her bölüm için uygun bileşeni seçiyor."));
  if (show) setTab("secim");
  try {
    const r = await compose(content);
    Object.assign(state, { content: r.content, sayfalar: r.sayfalar, elestirmen: r.elestirmen, yon: r.yon, eksik: r.eksik || [], provider: r.provider, model: r.model, uyari: r.uyari });
    state.aktif = r.elestirmen?.secim ?? 0;
    state.builtJson = JSON.stringify(state.draft);
    markDirty();
    renderPicks();
    await preview();
  } catch (e) {
    $("picks").replaceChildren(h("div", { class: "notice err" }, e.message));
  } finally {
    state.busy = false;
    $("build").disabled = false;
    $("build").textContent = "Sayfayı kur";
  }
}

$("build").addEventListener("click", () => build());
$("download").addEventListener("click", download);
$("open").addEventListener("click", openTab);
$("preset").addEventListener("change", (e) => {
  const bos = e.target.value === "bos";
  usePreset(e.target.value);
  // Boş sayfada kurulacak bir şey yok: hata göstermek yerine ilk kutuya odaklan
  if (bos) $("form").querySelector("input")?.focus();
  else build({ show: false });
});
document.querySelectorAll('input[name="device"]').forEach((i) => i.addEventListener("change", () => { state.device = i.value; layoutFrame(); }));
$("jsonCopy").addEventListener("click", () => { $("json").value = JSON.stringify(state.draft, null, 2); $("jsonErr").replaceChildren(); });
$("jsonApply").addEventListener("click", () => {
  $("jsonErr").replaceChildren();
  try {
    const raw = JSON.parse($("json").value);
    validateContent(raw);
    state.draft = { ...EMPTY(), ...raw };
    onEdit();
    renderPresets();
    renderForm();
  } catch (e) {
    $("jsonErr").replaceChildren(h("div", { class: "notice err" }, e instanceof ContentError ? e.message : `JSON okunamadı: ${e.message}`));
  }
});

fetch("/api/health").then((r) => r.json()).then((hl) => {
  if (!hl.secici) $("health").replaceChildren(h("div", { class: "notice warn" }, "Sunucuda model anahtarı ayarlı değil; bileşenler kurallara göre seçilecek."));
}).catch(() => {});

setTab("icerik");
if (matchMedia("(max-width: 960px)").matches) {
  state.device = "mobil";
  document.querySelector('input[name="device"][value="mobil"]').checked = true;
}
if (!restore()) state.draft = clone(PRESETS[state.preset].icerik);
renderPresets();
renderForm();
build({ show: false });
