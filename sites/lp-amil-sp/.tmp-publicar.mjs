import fs from "node:fs";
import path from "node:path";

const destino = process.argv[2];
if (!destino) throw new Error("uso: node .tmp-publicar.mjs <pasta-destino>");

const PASTAS = [
  "abc", "campinas", "sorocaba", "jundiai", "indaiatuba",
  "institucional", "sobre", "operadoras", "para-empresas", "para-voce",
  "contato", "politica-de-privacidade",
  "css", "fonts", "img",
];

const ARQUIVOS = [
  "index.html", "404.html",
  "robots.txt", "sitemap.xml", "llms.txt", "llms-full.txt",
  "favicon.png",
];

const DE_PUBLIC = ["_redirects"];

fs.rmSync(destino, { recursive: true, force: true });
fs.mkdirSync(destino, { recursive: true });

for (const p of PASTAS) {
  if (fs.existsSync(p)) {
    fs.cpSync(p, path.join(destino, p), { recursive: true });
  }
}
for (const a of ARQUIVOS) {
  if (fs.existsSync(a)) {
    fs.cpSync(a, path.join(destino, a));
  }
}
for (const a of DE_PUBLIC) {
  const origem = path.join("public", a);
  if (fs.existsSync(origem)) {
    fs.cpSync(origem, path.join(destino, a));
  }
}

let paginas = 0, bytes = 0;
(function contar(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const cheio = path.join(dir, e.name);
    if (e.isDirectory()) contar(cheio);
    else { bytes += fs.statSync(cheio).size; if (e.name.endsWith(".html")) paginas++; }
  }
})(destino);

console.log(`pasta pronta: ${destino}`);
console.log(`${paginas} paginas HTML, ${(bytes / 1048576).toFixed(1)} MB`);
