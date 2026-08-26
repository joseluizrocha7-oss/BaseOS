import fs from "node:fs";
import path from "node:path";

/**
 * Monta a pasta que sobe para o Cloudflare Pages.
 *
 * Nao se publica a pasta de trabalho: ela tem os templates, o build.mjs, o
 * cidades.json e o PENDENCIAS.md, que sao codigo e nota interna. Publicar a
 * pasta inteira ja deixou esses arquivos abertos no dominio uma vez.
 *
 * A lista abaixo e por inclusao de proposito: arquivo novo so sobe se alguem
 * escrever o nome dele aqui. Lista por exclusao esquece o que ainda nao existe.
 */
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

// Vao para a raiz do site, e nao dentro de /public/.
const DE_PUBLIC = ["_redirects"];

fs.rmSync(destino, { recursive: true, force: true });
fs.mkdirSync(destino, { recursive: true });

for (const p of PASTAS) {
  if (!fs.existsSync(p)) throw new Error(`pasta ausente: ${p}`);
  fs.cpSync(p, path.join(destino, p), { recursive: true });
}
for (const a of [...ARQUIVOS]) {
  if (!fs.existsSync(a)) throw new Error(`arquivo ausente: ${a}`);
  fs.cpSync(a, path.join(destino, a));
}
for (const a of DE_PUBLIC) {
  const origem = path.join("public", a);
  if (!fs.existsSync(origem)) throw new Error(`arquivo ausente: ${origem}`);
  fs.cpSync(origem, path.join(destino, a));
}

// Nada de codigo-fonte nem nota interna pode ter entrado.
const PROIBIDO = /^(_template.*\.html|build\.mjs|cidades\.json|PENDENCIAS\.md|.*\.mjs|_headers)$/;
const achados = [];
(function varrer(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const cheio = path.join(dir, e.name);
    if (e.isDirectory()) varrer(cheio);
    else if (PROIBIDO.test(e.name)) achados.push(cheio);
  }
})(destino);
if (achados.length) throw new Error("arquivo interno na pasta de publicacao: " + achados.join(", "));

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
console.log("raiz:", fs.readdirSync(destino).join(" "));
