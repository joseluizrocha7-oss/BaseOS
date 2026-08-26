/**
 * Prova que nenhuma Server Action ficou sem guarda.
 *
 * Server Action e endpoint POST publico: quem descobre o id da action chama
 * com o argumento que quiser. Se uma unica funcao exportada de um arquivo
 * "use server" nao verificar a sessao, ela e uma porta aberta para a base
 * inteira, e nada na interface denuncia isso.
 *
 * Por isso a regra e mecanica e nao depende de disciplina: rode
 * `npm run verificar` antes de subir. Falhou, nao sobe.
 *
 * Verifica tambem que o cliente do banco nao vaza para o navegador e que
 * nenhuma tabela guarda conteudo clinico.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

// fileURLToPath e nao .pathname: o caminho do projeto tem espaco, e o pathname
// da URL devolve ele codificado como %20.
const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const SRC = join(RAIZ, "src");

const GUARDAS = ["exigirSessao", "exigirGestor", "exigirSessaoApi"];

let falhas = 0;
function falhar(msg) {
  console.error("  FALHOU  " + msg);
  falhas++;
}

function arquivos(dir, ext = [".ts", ".tsx"]) {
  const saida = [];
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) {
      if (nome === "node_modules" || nome === ".next") continue;
      saida.push(...arquivos(caminho, ext));
    } else if (ext.some((e) => nome.endsWith(e))) {
      saida.push(caminho);
    }
  }
  return saida;
}

/**
 * Isola o corpo de cada funcao exportada contando chaves, para nao confundir
 * uma guarda que esta na funcao seguinte com uma guarda nesta.
 */
function funcoesExportadas(fonte) {
  const achadas = [];
  const re = /export\s+async\s+function\s+([A-Za-z0-9_]+)\s*\(/g;
  let m;
  while ((m = re.exec(fonte)) !== null) {
    let i = fonte.indexOf("{", re.lastIndex);
    if (i === -1) continue;
    let nivel = 0;
    let fim = i;
    for (; fim < fonte.length; fim++) {
      if (fonte[fim] === "{") nivel++;
      else if (fonte[fim] === "}") {
        nivel--;
        if (nivel === 0) break;
      }
    }
    achadas.push({ nome: m[1], corpo: fonte.slice(i, fim + 1) });
  }
  return achadas;
}

console.log("\n1. Toda Server Action verifica a sessao");
let actionsChecadas = 0;

for (const caminho of arquivos(SRC)) {
  const fonte = readFileSync(caminho, "utf8");
  const primeiraLinha = fonte.trimStart().split("\n")[0];
  if (!/^["']use server["'];?$/.test(primeiraLinha.trim())) continue;

  const rel = relative(RAIZ, caminho);
  for (const fn of funcoesExportadas(fonte)) {
    actionsChecadas++;
    if (!GUARDAS.some((g) => fn.corpo.includes(g + "("))) {
      falhar(`${rel}: ${fn.nome}() nao chama nenhuma de ${GUARDAS.join(", ")}`);
    }
  }
}
console.log(`  ${actionsChecadas} actions verificadas`);

console.log("\n2. Nenhuma action aceita corretoraId ou corretorId como argumento");

/** Recorta cada literal `z.object({ ... })` casando as chaves. */
function blocosZodObject(fonte) {
  const blocos = [];
  const re = /z\.object\(\s*\{/g;
  let m;
  while ((m = re.exec(fonte)) !== null) {
    let i = fonte.indexOf("{", m.index);
    let nivel = 0;
    let fim = i;
    for (; fim < fonte.length; fim++) {
      if (fonte[fim] === "{") nivel++;
      else if (fonte[fim] === "}") {
        nivel--;
        if (nivel === 0) break;
      }
    }
    blocos.push(fonte.slice(i, fim + 1));
  }
  return blocos;
}

for (const caminho of arquivos(SRC)) {
  const fonte = readFileSync(caminho, "utf8");
  if (!/^["']use server["']/.test(fonte.trimStart())) continue;
  const rel = relative(RAIZ, caminho);
  // O escopo sai da sessao. Aceitar por argumento e entregar a chave do
  // isolamento para quem chama a action. So o schema de ENTRADA importa:
  // `corretoraId` dentro de um `.values({...})` e o valor vindo da sessao.
  for (const bloco of blocosZodObject(fonte)) {
    for (const proibido of ["corretoraId", "corretorId"]) {
      if (new RegExp(`(^|[\\s,{])${proibido}\\s*:`).test(bloco)) {
        falhar(`${rel}: schema de entrada aceita ${proibido}`);
      }
    }
  }
}

console.log("\n3. A DAL e o cliente do banco nao vazam para o navegador");
for (const caminho of arquivos(SRC)) {
  const fonte = readFileSync(caminho, "utf8");
  if (!/^["']use client["']/.test(fonte.trimStart())) continue;
  const rel = relative(RAIZ, caminho);
  if (/from\s+["']@\/lib\/dal["']/.test(fonte)) {
    falhar(`${rel}: componente de cliente importa a DAL`);
  }
  if (/from\s+["']@\/db["']/.test(fonte)) {
    falhar(`${rel}: componente de cliente importa o banco`);
  }
  if (/from\s+["']@\/db\/schema["']/.test(fonte) && !/import\s+type/.test(fonte)) {
    falhar(`${rel}: componente de cliente importa o schema em runtime`);
  }
}

console.log("\n4. A DAL esta marcada como server-only");
const dal = readFileSync(join(SRC, "lib", "dal.ts"), "utf8");
if (!dal.includes('import "server-only"')) {
  falhar("src/lib/dal.ts nao tem import 'server-only'");
}

console.log("\n5. Nenhum campo de conteudo clinico no schema");
const schema = readFileSync(join(SRC, "db", "schema.ts"), "utf8");
// A DPS fica no sistema da operadora. Aqui so o flag e a data: guardar o
// conteudo e passivo puro, sem nenhuma norma da ANS que obrigue o corretor.
const CLINICOS = [
  /\bcid\s*:/i,
  /\bcids\s*:/i,
  /\bcidNotes\s*:/i,
  /\bdiagnostico\w*\s*:/i,
  /\bdoenca\w*\s*:/i,
  /\bpatologia\w*\s*:/i,
  /\bmedicament\w*\s*:/i,
  /\bdeclaracaoSaude\s*:/i,
  /\bdpsConteudo\s*:/i,
  /\bdpsRespostas\s*:/i,
];
for (const re of CLINICOS) {
  const achado = schema.match(re);
  // "cidade" nao entra: o \b antes de "cid" nao basta, porque o : do regex
  // exige o fim do identificador, mas mantemos o teste explicito por clareza.
  if (achado) {
    falhar(`schema.ts tem campo que sugere conteudo clinico: ${achado[0]}`);
  }
}

console.log("\n6. O middleware nao e tratado como autorizacao");
const mw = readFileSync(join(SRC, "middleware.ts"), "utf8");
if (!/NAO E AUTORIZACAO|nao e autorizacao/i.test(mw)) {
  falhar("src/middleware.ts perdeu o aviso de que nao e camada de autorizacao");
}

console.log("");
if (falhas > 0) {
  console.error(`${falhas} verificacao(oes) falharam.\n`);
  process.exit(1);
}
console.log("Tudo certo.\n");
