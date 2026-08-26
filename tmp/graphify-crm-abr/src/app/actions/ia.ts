"use server";

import { GoogleGenAI } from "@google/genai";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { leads } from "@/db/schema";
import {
  exigirLeadNoEscopo,
  exigirSessao,
  registrarAuditoria,
} from "@/lib/dal";
import { COLUNAS, ETAPAS, MODALIDADE_LABEL } from "@/lib/funil";

/**
 * Analise da abordagem por IA.
 *
 * Duas decisoes que valem mais que o codigo:
 *
 * 1. **Telefone e e-mail nao saem daqui.** A analise nao precisa deles, e cada
 *    campo enviado a um terceiro e um dado pessoal a mais fora do nosso
 *    controle. Vai o primeiro nome, a etapa, o valor e o historico escrito
 *    pelo corretor. Minimizacao nao e formalidade: e o que mantem o provedor
 *    de IA como operador de um conjunto pequeno, e nao da carteira inteira.
 *
 * 2. **A IA nao inventa preco, carencia nem cobertura.** Ela le o que o
 *    corretor escreveu e devolve abordagem. Numero de plano de saude sai de
 *    tabela da operadora, e uma sugestao inventada vira promessa que a
 *    corretora nao cumpre.
 */

const AnaliseSchema = z.object({
  diagnostico: z.string(),
  risco: z.enum(["baixo", "medio", "alto"]),
  mensagem_sugerida: z.string(),
  proximo_passo: z.string(),
  etapa_sugerida: z.enum(ETAPAS),
});

export type Analise = z.infer<typeof AnaliseSchema>;

export type ResultadoIA =
  | { ok: true; analise: Analise }
  | { ok: false; erro: string };

/**
 * Schema em JSON puro porque e o que a API do Gemini aceita em
 * `responseJsonSchema`. O Zod acima valida a resposta depois: schema no
 * pedido nao dispensa conferir o que voltou.
 */
const SCHEMA_RESPOSTA = {
  type: "object",
  properties: {
    diagnostico: {
      type: "string",
      description:
        "O que a abordagem atual acertou e o que travou, em no maximo 3 frases.",
    },
    risco: {
      type: "string",
      enum: ["baixo", "medio", "alto"],
      description: "Risco de perder esse lead se nada mudar.",
    },
    mensagem_sugerida: {
      type: "string",
      description:
        "Mensagem pronta para enviar no WhatsApp agora, no maximo 4 linhas.",
    },
    proximo_passo: {
      type: "string",
      description: "A proxima acao concreta do corretor, em uma frase.",
    },
    etapa_sugerida: {
      type: "string",
      enum: [...ETAPAS],
      description: "Em qual etapa do funil esse lead deveria estar hoje.",
    },
  },
  required: [
    "diagnostico",
    "risco",
    "mensagem_sugerida",
    "proximo_passo",
    "etapa_sugerida",
  ],
} as const;

const SISTEMA = `Voce apoia corretores de plano de saude no Brasil.

Contexto do negocio: a ABR Corretora vende planos de saude e odontologicos,
individuais, familiares, PME a partir de 2 vidas e adesao. O corretor conversa
com o cliente por WhatsApp.

Como escrever:
- Portugues do Brasil, tom consultivo e direto, sem jargao de venda agressiva.
- NUNCA use travessao. Resolva com virgula, dois pontos, ponto final ou parenteses.
- Nao prometa preco, carencia, cobertura, rede credenciada ou aprovacao que nao
  esteja escrita no historico. Faltando o dado, oriente o corretor a confirmar.
- Nao invente que o cliente disse algo que nao esta no historico.
- Nada de "otima pergunta", "com certeza" e aquecimento. Va ao ponto.

Sobre o diagnostico: seja util, nao gentil. Se o corretor mandou proposta e
sumiu, diga isso. Se o follow-up venceu, o problema e cadencia, nao preco.`;

/**
 * Modelos em ordem de preferencia.
 *
 * O Gemini devolve 503 "high demand" com frequencia nos modelos novos, e isso
 * nao e defeito do nosso lado: e fila do Google. Sem alternativa, o corretor
 * clica, ve erro e nao clica mais. Entao tenta de novo no mesmo modelo e,
 * persistindo, cai para o proximo.
 */
function modelosEmOrdem(): string[] {
  const preferido = process.env.GEMINI_MODEL || "gemini-3.6-flash";
  const reservas = [
    "gemini-3.6-flash",
    "gemini-3.5-flash",
    "gemini-3.1-flash-lite",
  ];
  return [preferido, ...reservas.filter((m) => m !== preferido)];
}

/** Tira a cerca de markdown que alguns modelos colocam em volta do JSON. */
function limparCerca(texto: string): string {
  const limpo = texto.trim();
  if (!limpo.startsWith("```")) return limpo;
  return limpo
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
}

function ehSobrecarga(mensagem: string): boolean {
  return /503|429|unavailable|overloaded|high demand|quota|rate limit/i.test(
    mensagem,
  );
}

function esperar(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Duas tentativas por modelo, com pausa curta entre elas, e so entao troca de
 * modelo. Sobrecarga costuma passar em segundos. Erro de verdade (chave
 * invalida) nao melhora repetindo, entao sobe na hora.
 */
async function gerarComTentativas(
  ai: GoogleGenAI,
  ficha: string,
): Promise<string | null> {
  const pedido =
    `Analise a abordagem deste lead e devolva a proxima mensagem a enviar.

${ficha}`;
  let ultimoErro: unknown = null;

  for (const modelo of modelosEmOrdem()) {
    for (let tentativa = 1; tentativa <= 2; tentativa++) {
      try {
        const resposta = await ai.models.generateContent({
          model: modelo,
          contents: pedido,
          config: {
            systemInstruction: SISTEMA,
            responseMimeType: "application/json",
            responseJsonSchema: SCHEMA_RESPOSTA,
            temperature: 0.4,
            // Sem teto, um modelo com raciocinio pode gastar a saida inteira
            // pensando e devolver texto vazio, ou cortar o JSON no meio.
            maxOutputTokens: 2048,
          },
        });
        if (resposta.text) return resposta.text;
      } catch (erro) {
        ultimoErro = erro;
        const mensagem = erro instanceof Error ? erro.message : String(erro);
        if (/api[_ ]?key|permission|unauthenticated|401|403/i.test(mensagem)) {
          throw erro;
        }
        if (!ehSobrecarga(mensagem)) break;
        if (tentativa === 1) await esperar(1500);
      }
    }
  }

  console.error("[ia] nenhum modelo respondeu", ultimoErro);
  return null;
}

function diasEntre(de: Date | null, ate: Date): number | null {
  if (!de) return null;
  return Math.floor((ate.getTime() - de.getTime()) / 86_400_000);
}

export async function analisarAbordagem(leadId: number): Promise<ResultadoIA> {
  try {
    const usuario = await exigirSessao();
    await exigirLeadNoEscopo(usuario, leadId);

    const chave = process.env.GEMINI_API_KEY;
    if (!chave) {
      return {
        ok: false,
        erro:
          "A chave da API de IA não está configurada. Defina GEMINI_API_KEY nas variáveis de ambiente.",
      };
    }

    const [lead] = await db
      .select({
        nome: leads.nome,
        etapa: leads.etapa,
        modalidade: leads.modalidade,
        vidas: leads.vidas,
        cidade: leads.cidade,
        mensalidade: leads.mensalidade,
        observacoes: leads.observacoes,
        origem: leads.origem,
        criadoEm: leads.criadoEm,
        ultimoContato: leads.ultimoContato,
        proximoFollowUp: leads.proximoFollowUp,
        ultimaMovimentacao: leads.ultimaMovimentacao,
      })
      .from(leads)
      .where(eq(leads.id, leadId))
      .limit(1);

    if (!lead) return { ok: false, erro: "Lead não encontrado." };

    const agora = new Date();
    const diasSemContato = diasEntre(lead.ultimoContato, agora);
    const diasParado = diasEntre(lead.ultimaMovimentacao, agora);
    const followUpVencidoHa = lead.proximoFollowUp
      ? diasEntre(lead.proximoFollowUp, agora)
      : null;

    // So o necessario. Sem telefone, sem e-mail, sem sobrenome.
    const ficha = [
      `Primeiro nome: ${lead.nome.trim().split(/\s+/)[0]}`,
      `Etapa atual: ${COLUNAS[lead.etapa].titulo}`,
      `Criterio de saida dessa etapa: ${COLUNAS[lead.etapa].criterio}`,
      lead.modalidade
        ? `Modalidade: ${MODALIDADE_LABEL[lead.modalidade]}`
        : "Modalidade: nao informada",
      lead.vidas ? `Vidas: ${lead.vidas}` : null,
      lead.cidade ? `Cidade: ${lead.cidade}` : null,
      lead.origem ? `Origem: ${lead.origem}` : null,
      lead.mensalidade
        ? `Valor da proposta enviada: R$ ${lead.mensalidade}`
        : "Valor da proposta: ainda nao registrado",
      diasSemContato == null
        ? "Ultimo contato: nunca registrado"
        : `Ultimo contato: ha ${diasSemContato} dia(s)`,
      followUpVencidoHa == null
        ? "Follow-up: nenhum agendado"
        : followUpVencidoHa > 0
          ? `Follow-up combinado venceu ha ${followUpVencidoHa} dia(s)`
          : `Follow-up agendado para daqui a ${-followUpVencidoHa} dia(s)`,
      `Card parado ha ${diasParado ?? 0} dia(s)`,
      "",
      "Historico escrito pelo corretor:",
      lead.observacoes?.trim() || "(nada registrado)",
    ]
      .filter(Boolean)
      .join("\n");

    const ai = new GoogleGenAI({ apiKey: chave });
    const texto = await gerarComTentativas(ai, ficha);

    if (!texto) {
      return {
        ok: false,
        erro:
          "A IA está sobrecarregada no momento e não respondeu em nenhum dos modelos. Tente de novo em alguns minutos.",
      };
    }

    // Schema no pedido nao dispensa validar o que voltou. E modelo de reserva
    // as vezes ignora o formato e devolve o JSON dentro de cerca de markdown.
    let bruto: unknown;
    try {
      bruto = JSON.parse(limparCerca(texto));
    } catch {
      console.error("[ia] resposta nao era JSON:", texto.slice(0, 300));
      return { ok: false, erro: "A IA devolveu uma resposta fora do formato." };
    }

    const analise = AnaliseSchema.safeParse(bruto);
    if (!analise.success) {
      console.error("[ia] fora do schema:", JSON.stringify(bruto).slice(0, 300));
      return { ok: false, erro: "A IA devolveu uma resposta fora do formato." };
    }

    await registrarAuditoria({
      usuario,
      acao: "lead.analisar_ia",
      tabela: "leads",
      registroId: leadId,
      camposTocados: [],
    });

    return { ok: true, analise: analise.data };
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : String(erro);
    if (/api[_ ]?key|permission|unauthenticated/i.test(mensagem)) {
      return { ok: false, erro: "Chave da API de IA inválida ou sem permissão." };
    }
    if (/quota|rate|429/i.test(mensagem)) {
      return {
        ok: false,
        erro: "Limite da API de IA atingido. Tente de novo em instantes.",
      };
    }
    if (/not found|404/i.test(mensagem)) {
      return {
        ok: false,
        erro:
          "O modelo configurado não existe para essa chave. Ajuste GEMINI_MODEL.",
      };
    }
    if (ehSobrecarga(mensagem)) {
      return {
        ok: false,
        erro:
          "A IA está sobrecarregada no momento. Tente de novo em alguns minutos.",
      };
    }
    // Nunca devolver o JSON cru da API para a tela: quem le e corretor, nao
    // quem escreveu o codigo.
    console.error("[ia] falha ao analisar", erro);
    return {
      ok: false,
      erro: "Não consegui analisar agora. O erro foi registrado no servidor.",
    };
  }
}
