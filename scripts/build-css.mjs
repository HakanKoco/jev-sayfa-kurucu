// Bileşen havuzunun CSS'ini Tailwind v4 ile derler: public/bilesen/bilesenler.css
import { execFileSync } from "node:child_process";
import path from "node:path";
import fs from "node:fs";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const outFile = path.join(root, "public/bilesen/bilesenler.css");
execFileSync(path.join(root, "node_modules/.bin/tailwindcss"), ["-i", path.join(root, "styles/bilesenler.css"), "-o", outFile, "--minify"], { stdio: "inherit", cwd: root });
console.log("bilesenler.css:", (fs.statSync(outFile).size / 1024).toFixed(1), "KB");
