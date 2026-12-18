// Serbest yazılmış grafik verisini etiket–değer listesine çevirir. Model kullanılmaz; kurallar sabittir:
//   - Öğeler satırlarla (satır kipi) ya da satır, noktalı virgül ve "virgül + boşluk" ile ayrılır.
//   - Bir öğede kelimeler etiket, ardından gelen en fazla iki sayı değerdir: "Ocak 120", "Kahve: %34", "Oca: 2100 / 1800".
//     Sayıdan sonra gelen kelime yeni öğe başlatır: "Ocak 120 Şubat 150" iki öğedir.
//   - Etiket en az bir parça olarak kalır: "2021 88" → etiket "2021", değer 88.
//   - Türkçe sayı yazımı: "1.200" bin iki yüz, "0,5" yarım; "%34" ya da "34%" yüzde olarak işaretlenir.

const SAYI_PARCASI = /^%?[-+]?\d[\d.]*(,\d+)?%?$/;

/** "1.200" → 1200, "0,5" → 0.5, "%34" → 34, "12.5" → 12.5; sayı değilse null */
export function sayiOku(t) {
  let s = String(t ?? "").trim();
  if (!SAYI_PARCASI.test(s)) return null;
  s = s.replace(/%/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^[-+]?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/**
 * @param {string} metin
 * @param {{satir?: boolean}} [opt]  satir: true → yalnızca satır sonları öğe ayırır (etiketlerde virgül olabilir)
 * @returns {{ veriler: {etiket:string, deger:number, deger2?:number}[], yuzde: boolean, ikiSeri: boolean, atlanan: string[] }}
 */
export function veriAyristir(metin, opt = {}) {
  const ayrac = opt.satir ? /\n+/ : /\n+|;\s*|,\s+/;
  const veriler = [];
  const atlanan = [];
  let yuzde = false;
  const yil = (t) => /^(19|20)\d{2}$/.test(t);
  for (const ham of String(metin || "").split(ayrac)) {
    const oge = ham.trim().replace(/\s*[:=]\s+/g, " ").replace(/\s*\/\s*/g, " ").replace(/\s+/g, " ").replace(/[.:]$/, "");
    if (!oge) continue;
    // Parçaları sırayla yürü: kelimeler etiketi, ardından gelen en fazla iki sayı değeri kurar; sayıdan sonra gelen
    // kelime (ya da etiketi yıl olan öğeden sonra gelen yeni bir yıl) yeni bir öğe başlatır: "Ocak 120 Şubat 150"
    let cur = { etiket: [], deger: [] };
    const bitir = () => {
      if (cur.etiket.length && cur.deger.length) {
        const etiket = cur.etiket.join(" ").replace(/[:=]$/, "").trim();
        veriler.push(cur.deger.length === 2 ? { etiket, deger: cur.deger[0], deger2: cur.deger[1] } : { etiket, deger: cur.deger[0] });
      } else if (cur.etiket.length || cur.deger.length) atlanan.push([...cur.etiket, ...cur.deger].join(" "));
      cur = { etiket: [], deger: [] };
    };
    for (const t of oge.split(" ")) {
      if (/^yüzde$/i.test(t)) { yuzde = true; continue; }
      const n = sayiOku(t);
      if (n != null && cur.etiket.length) {
        if (cur.deger.length && (cur.deger.length === 2 || (yil(t) && yil(cur.etiket.join(""))))) { bitir(); cur.etiket.push(t); continue; }
        if (/%/.test(t)) yuzde = true;
        cur.deger.push(n);
      } else if (n != null) cur.etiket.push(t);
      else {
        if (cur.deger.length) bitir();
        cur.etiket.push(t);
      }
    }
    bitir();
  }
  const ikiSeri = veriler.length > 0 && veriler.every((v) => v.deger2 != null);
  if (!ikiSeri) for (const v of veriler) delete v.deger2;
  return { veriler, yuzde, ikiSeri, atlanan };
}

/** Veriyi düzenleme kutusunda gösterilecek metne çevirir (veriAyristir'in satır kipiyle geri okunur) */
export function veriYaz(veriler, birim) {
  const f = (n) => String(n).replace(".", ",");
  const yuzde = birim === "%" ? "%" : "";
  return (veriler || []).map((v) => `${v.etiket}: ${yuzde}${f(v.deger)}${v.deger2 != null ? ` / ${yuzde}${f(v.deger2)}` : ""}`).join("\n");
}
