// Bileşen havuzunun CSS'ini Tailwind v4 ile derler: public/bilesen/bilesenler.css
import { execFileSync } from "node:child_process";
import path from "node:path";
import fs from "node:fs";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const outFile = path.join(root, "public/bilesen/bilesenler.css");
execFileSync(path.join(root, "node_modules/.bin/tailwindcss"), ["-i", path.join(root, "styles/bilesenler.css"), "-o", outFile, "--minify"], { stdio: "inherit", cwd: root });
console.log("bilesenler.css:", (fs.statSync(outFile).size / 1024).toFixed(1), "KB");

// Derlenen CSS'te kullanılan renk paletleri: tasarım yönü yalnızca bunları yeniden tanımlar
const css = fs.readFileSync(path.join(root, "public/bilesen/bilesenler.css"), "utf8");
const used = [...new Set([...css.matchAll(/--color-([a-z]+)-\d+:/g)].map((m) => m[1]))].sort();
fs.writeFileSync(path.join(root, "public/shared/renkler.js"), `// Otomatik üretildi (scripts/build-css.mjs): bileşenlerin kullandığı Tailwind renk paletleri.\nexport const PALETLER = ${JSON.stringify(used)};\n`);
console.log("paletler:", used.join(", "));
