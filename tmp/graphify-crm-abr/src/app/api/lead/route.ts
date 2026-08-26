import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { and, eq, gte, sql } from "drizzle-orm";

import { db } from "@/db";
import { consentimentos, corretoras, leads } from "@/db/schema";
import { espelharNaPlanilha } from "@/lib/planilha";

/**
 * Entrada de lead vinda da landing page.
 *
 * E a peca de maior valor do sistema inteiro: enquanto o lead cair so no
 * WhatsApp, alguem precisa transcrever, e duplicacao de trabalho e a causa
 * numero um de abandono de CRM.
 *
 * Grava no MESMO POST tres coisas que depois nao tem como reconstruir:
 * a origem de campanha, o horario carimbado pelo servidor e a prova do
 * consentimento (texto exibido, versao da politica, IP e user agent).
 */

export const runtime = "nodejs";

const entradaSchema = z.object({
  nome: z.string().trim().min(2).max(200),
  telefone: z.string().trim().min(8).max(40),
  email: z.string().trim().max(200).optional().default(""),
  cidade: z.string().trim().max(120).optional().default(""),
  modalidade: z
    .enum(["PME", "Adesao", "Individual", "Odontologico", "Senior"])
    .optional(),
  vidas: z.coerce.number().int().min(1).max(999).optional(),

  utm_source: z.string().trim().max(200).optional().default(""),
  utm_medium: z.string().trim().max(200).optional().default(""),
  utm_campaign: z.string().trim().max(200).optional().default(""),
  utm_term: z.string().trim().max(200).optional().default(""),
  gclid: z.string().trim().max(300).optional().default(""),
  pagina: z.string().trim().max(500).optional().default(""),

  // Prova do consentimento. Sem o texto exibido nao existe prova: o art. 8,
  // par. 2 poe o onus no controlador, e o que vale e a redacao do momento do
  // aceite, nao a redacao atual do site.
  consentimento_aceito: z.boolean(),
  consentimento_texto: z.string().trim().min(10).max(2000),
  politica_versao: z.string().trim().max(20).optional().default("1.0"),

  // Campo invisivel no formulario. Preenchido, e robo.
  website: z.string().max(200).optional().default(""),
});

/**
 * A UTM fala "google"; a planilha fala "Google Ads". Traduzir aqui mantem a
 * coluna Origem com as mesmas opcoes que a corretora ja usa, sem perder a UTM
 * crua, que continua gravada no lead.
 */
function origemDaUtm(utm: string): string {
  const s = utm.trim().toLowerCase();
  if (s.includes("google")) return "Google Ads";
  if (s.includes("instagram") || s === "ig") return "Instagram";
  if (s.includes("facebook") || s === "fb" || s === "meta") return "Facebook Ads";
  if (s.includes("whatsapp")) return "WhatsApp";
  if (s.includes("indica")) return "Indicacao";
  if (s === "site" || s === "direct" || s === "organico") return "Site";
  return "Outro";
}

function ipDaRequisicao(req: NextRequest): string | null {
  const cf = req.headers.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip");
}

function origensPermitidas(): string[] {
  return (process.env.LEAD_ORIGENS_PERMITIDAS || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
}

function cabecalhosCors(origem: string | null) {
  const permitidas = origensPermitidas();
  const liberada =
    origem && permitidas.some((p) => origem === p) ? origem : permitidas[0];

  return {
    "Access-Control-Allow-Origin": liberada || "",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, x-ingest-token",
    "Access-Control-Max-Age": "86400",
  };
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: cabecalhosCors(req.headers.get("origin")),
  });
}

export async function POST(req: NextRequest) {
  const origem = req.headers.get("origin");
  const cors = cabecalhosCors(origem);

  /**
   * Duas portas, e a mais forte manda.
   *
   * Havendo INGEST_TOKEN configurado, ele e obrigatorio: e o caminho para a
   * landing page postar atraves de um Worker que guarda o segredo, ja que
   * pagina estatica nao consegue guardar nada.
   *
   * Sem token configurado, vale a lista de origens. Menos forte, e o mesmo
   * nivel de exposicao de qualquer formulario de contato publico, com brinde
   * de armadilha e limite por IP abaixo.
   */
  const tokenEsperado = process.env.INGEST_TOKEN;
  if (tokenEsperado) {
    if (req.headers.get("x-ingest-token") !== tokenEsperado) {
      return NextResponse.json(
        { erro: "nao_autorizado" },
        { status: 401, headers: cors },
      );
    }
  } else {
    const permitidas = origensPermitidas();
    if (permitidas.length > 0 && (!origem || !permitidas.includes(origem))) {
      return NextResponse.json(
        { erro: "origem_nao_permitida" },
        { status: 403, headers: cors },
      );
    }
  }

  let bruto: unknown;
  try {
    bruto = await req.json();
  } catch {
    return NextResponse.json(
      { erro: "json_invalido" },
      { status: 400, headers: cors },
    );
  }

  const analise = entradaSchema.safeParse(bruto);
  if (!analise.success) {
    return NextResponse.json(
      { erro: "dados_invalidos", detalhes: analise.error.issues },
      { status: 400, headers: cors },
    );
  }
  const dados = analise.data;

  // Armadilha: responde 200 para o robo nao aprender que foi barrado, e nao
  // grava nada.
  if (dados.website) {
    return NextResponse.json({ ok: true }, { status: 200, headers: cors });
  }

  // Sem aceite nao existe base para gravar. Recusa explicita, nao gravacao
  // silenciosa "para nao perder o lead".
  if (!dados.consentimento_aceito) {
    return NextResponse.json(
      { erro: "consentimento_obrigatorio" },
      { status: 400, headers: cors },
    );
  }

  const corretoraId = Number(process.env.LEAD_CORRETORA_ID || "1");
  const [corretora] = await db
    .select({
      id: corretoras.id,
      retencaoLeadDias: corretoras.retencaoLeadDias,
      versaoPolitica: corretoras.versaoPolitica,
    })
    .from(corretoras)
    .where(and(eq(corretoras.id, corretoraId), eq(corretoras.ativo, true)))
    .limit(1);

  if (!corretora) {
    return NextResponse.json(
      { erro: "corretora_indisponivel" },
      { status: 500, headers: cors },
    );
  }

  const ip = ipDaRequisicao(req);
  const userAgent = req.headers.get("user-agent");

  // Limite por IP na ultima hora. Contamos no consentimento porque e a unica
  // tabela que guarda IP, e ela nasce junto com o lead.
  if (ip) {
    const umaHoraAtras = new Date(Date.now() - 60 * 60 * 1000);
    const [{ total }] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(consentimentos)
      .where(
        and(eq(consentimentos.ip, ip), gte(consentimentos.criadoEm, umaHoraAtras)),
      );

    if (total >= 20) {
      return NextResponse.json(
        { erro: "muitas_tentativas" },
        { status: 429, headers: cors },
      );
    }
  }

  const telefone = dados.telefone.replace(/\D/g, "");

  // Deduplicacao pelo telefone: o mesmo contato volta por campanhas
  // diferentes, e dois cards do mesmo titular fazem dois corretores ligarem
  // para a mesma pessoa.
  const [existente] = await db
    .select({ id: leads.id })
    .from(leads)
    .where(
      and(eq(leads.corretoraId, corretora.id), eq(leads.telefone, telefone)),
    )
    .limit(1);

  const expiraEm = new Date();
  expiraEm.setDate(expiraEm.getDate() + corretora.retencaoLeadDias);

  let leadId: number;

  if (existente) {
    // Nao sobrescreve o cadastro: registra o retorno como novo toque e
    // renova o prazo de retencao.
    await db
      .update(leads)
      .set({
        ultimaMovimentacao: new Date(),
        atualizadoEm: new Date(),
        expiraEm,
      })
      .where(eq(leads.id, existente.id));
    leadId = existente.id;
  } else {
    const [novo] = await db
      .insert(leads)
      .values({
        corretoraId: corretora.id,
        // Sem dono ainda: a distribuicao e decisao da corretora, e atribuir
        // no automatico esconderia lead sem responsavel.
        corretorId: null,
        nome: dados.nome,
        telefone,
        email: dados.email || null,
        cidade: dados.cidade || null,
        modalidade: dados.modalidade,
        vidas: dados.vidas,
        utmSource: dados.utm_source || null,
        utmMedium: dados.utm_medium || null,
        utmCampaign: dados.utm_campaign || null,
        utmTerm: dados.utm_term || null,
        gclid: dados.gclid || null,
        paginaEntrada: dados.pagina || null,
        canal: "landing_page",
        etapa: "novo",
        baseLegal: "art7_V",
        expiraEm,
      })
      .returning({ id: leads.id });
    leadId = novo.id;
  }

  // Uma linha por aceite, sempre. Nunca UPDATE: a prova e o historico.
  await db.insert(consentimentos).values({
    leadId,
    finalidade: "receber_cotacao_plano_de_saude",
    textoExibido: dados.consentimento_texto,
    versaoPolitica: dados.politica_versao || corretora.versaoPolitica,
    aceito: true,
    ip,
    userAgent,
    origem: dados.pagina || origem || null,
  });

  /**
   * Espelho na planilha, depois de gravado e com o consentimento registrado.
   * Sem `await`: a resposta ao formulario nao espera o Google, e falha la nao
   * pode custar o lead que ja esta salvo aqui.
   */
  void espelharNaPlanilha({
    id: leadId,
    dataEntrada: new Date().toISOString(),
    nome: dados.nome,
    telefone,
    email: dados.email || null,
    origem: dados.utm_source ? origemDaUtm(dados.utm_source) : null,
    etapa: "Novo Lead",
    campanha: dados.utm_campaign || null,
    pagina: dados.pagina || null,
  });

  return NextResponse.json(
    { ok: true, leadId },
    { status: 201, headers: cors },
  );
}

// Fecha a outra porta explicitamente: metodo nao tratado devolvendo 404
// generico confunde depuracao de integracao.
export async function GET() {
  return NextResponse.json({ erro: "metodo_nao_permitido" }, { status: 405 });
}
