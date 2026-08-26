/**
 * Importa a planilha "Infinity Leads CRM" para dentro do CRM.
 *
 *   npm run importar-planilha "caminho/para/arquivo.csv"
 *
 * Regras que valem aqui e nao valem numa carga qualquer:
 *
 * - A linha de exemplo da planilha (Maria Souza / Studio MS Estetica) nao
 *   entra. Ela e texto de template, nao cliente.
 * - Telefone repetido vira um lead so. A planilha tem o mesmo numero em duas
 *   linhas, e dois cards do mesmo titular fazem dois corretores ligarem para a
 *   mesma pessoa.
 * - Rodar de novo nao duplica: telefone que ja existe e ignorado.
 * - A base legal desses leads e a mesma do formulario (art. 7, V), mas sem
 *   prova de consentimento gravada, porque eles nasceram fora do site. Isso
 *   fica registrado no card, nao escondido.
 */
import { readFileSync } from "node:fs";
import { and, eq } from "drizzle-orm";

import { db } from "../src/db";
import { corretoras, leads, user } from "../src/db/schema";
import type { Etapa, Origem } from "../src/lib/funil";

const ETAPA_DA_PLANILHA: Record<string, Etapa> = {
  "Novo Lead": "novo",
  "Contato Feito": "contato_feito",
  Qualificado: "qualificado",
  "Proposta Enviada": "cotacao_enviada",
  "Negociação": "negociacao",
  "Fechado Ganho": "fechado_ganho",
  "Fechado Perdido": "perdido",
};

const ORIGEM_DA_PLANILHA: Record<string, Origem> = {
  Instagram: "Instagram",
  "Facebook Ads": "Facebook Ads",
  "Google Ads": "Google Ads",
  "Indicação": "Indicacao",
  Site: "Site",
  WhatsApp: "WhatsApp",
  Outro: "Outro",
};

/** CSV do Google Sheets: aspas duplas escapadas por duplicacao. */
function lerCsv(texto: string): string[][] {
  const linhas: string[][] = [];
  let campo = "";
  let linha: string[] = [];
  let dentroDeAspas = false;

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (dentroDeAspas) {
      if (c === '"') {
        if (texto[i + 1] === '"') {
          campo += '"';
          i++;
        } else dentroDeAspas = false;
      } else campo += c;
      continue;
    }
    if (c === '"') dentroDeAspas = true;
    else if (c === ",") {
      linha.push(campo);
      campo = "";
    } else if (c === "\n") {
      linha.push(campo);
      linhas.push(linha);
      linha = [];
      campo = "";
    } else if (c !== "\r") campo += c;
  }
  if (campo || linha.length) {
    linha.push(campo);
    linhas.push(linha);
  }
  return linhas;
}

function data(valor: string): Date | null {
  const m = valor.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), 12);
}

function dinheiro(valor: string): string | null {
  const limpo = valor.replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
  if (!limpo) return null;
  const n = Number(limpo);
  return Number.isFinite(n) && n > 0 ? n.toFixed(2) : null;
}

function texto(valor: string | undefined): string | null {
  const limpo = (valor ?? "").trim();
  return limpo === "" ? null : limpo;
}

async function main() {
  const caminho = process.argv[2];
  if (!caminho) {
    console.error('Uso: npm run importar-planilha "arquivo.csv"');
    process.exit(1);
  }

  const linhas = lerCsv(readFileSync(caminho, "utf8"));
  const cabecalho = linhas.findIndex((l) => l[0]?.trim() === "ID");
  if (cabecalho < 0) throw new Error("Nao encontrei a linha de cabecalho (ID).");

  const col = Object.fromEntries(
    linhas[cabecalho].map((nome, i) => [nome.trim(), i]),
  ) as Record<string, number>;

  const [corretora] = await db
    .select({ id: corretoras.id, retencao: corretoras.retencaoLeadDias })
    .from(corretoras)
    .limit(1);
  if (!corretora) throw new Error("Nenhuma corretora na base.");

  const equipe = await db
    .select({ id: user.id, nome: user.name })
    .from(user)
    .where(eq(user.corretoraId, corretora.id));

  function responsavel(nome: string | null): string | null {
    if (!nome) return null;
    const primeiro = nome.trim().split(/\s+/)[0].toLowerCase();
    const achado = equipe.find((u) =>
      u.nome.toLowerCase().startsWith(primeiro),
    );
    return achado?.id ?? null;
  }

  const vistos = new Set<string>();
  let inseridos = 0;
  const pulados: string[] = [];

  for (const linha of linhas.slice(cabecalho + 1)) {
    const nome = texto(linha[col["Nome do Lead"]]);
    const telefoneBruto = texto(linha[col["WhatsApp/Telefone"]]);
    if (!nome || !telefoneBruto) continue;

    const observacoes = texto(linha[col["Observações"]]);
    if (observacoes?.startsWith("Exemplo")) {
      pulados.push(`${nome}: linha de exemplo da planilha`);
      continue;
    }

    const telefone = telefoneBruto.replace(/\D/g, "");
    if (vistos.has(telefone)) {
      pulados.push(`${nome}: telefone ${telefone} repetido na planilha`);
      continue;
    }
    vistos.add(telefone);

    const [jaExiste] = await db
      .select({ id: leads.id })
      .from(leads)
      .where(
        and(eq(leads.corretoraId, corretora.id), eq(leads.telefone, telefone)),
      )
      .limit(1);
    if (jaExiste) {
      pulados.push(`${nome}: ja estava no CRM (lead ${jaExiste.id})`);
      continue;
    }

    const etapa =
      ETAPA_DA_PLANILHA[texto(linha[col["Etapa"]]) ?? ""] ?? "novo";
    const entrada = data(linha[col["Data Entrada"]] ?? "") ?? new Date();
    const expiraEm = new Date(entrada);
    expiraEm.setDate(expiraEm.getDate() + corretora.retencao);

    await db.insert(leads).values({
      corretoraId: corretora.id,
      corretorId: responsavel(texto(linha[col["Responsável"]])),
      nome,
      telefone,
      email: texto(linha[col["Email"]]),
      razaoSocial: texto(linha[col["Empresa"]]),
      origem: ORIGEM_DA_PLANILHA[texto(linha[col["Origem"]]) ?? ""] ?? "Outro",
      canal: "planilha",
      etapa,
      mensalidade: dinheiro(linha[col["Valor Proposta (R$)"]] ?? ""),
      ultimoContato: data(linha[col["Último Contato"]] ?? ""),
      proximoFollowUp: data(linha[col["Próximo Follow-up"]] ?? ""),
      observacoes,
      // Perdido sem motivo na planilha entra como "outro": o texto do que
      // aconteceu esta nas observacoes e nao se perde.
      motivoPerda: etapa === "perdido" ? "outro" : null,
      perdidoEm: etapa === "perdido" ? entrada : null,
      criadoEm: entrada,
      ultimaMovimentacao: data(linha[col["Último Contato"]] ?? "") ?? entrada,
      baseLegal: "art7_V",
      expiraEm,
    });
    inseridos++;
  }

  console.log(`\nImportados: ${inseridos}`);
  if (pulados.length) {
    console.log(`Pulados: ${pulados.length}`);
    for (const p of pulados) console.log(`  - ${p}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((erro) => {
    console.error("Falhou:", erro);
    process.exit(1);
  });
