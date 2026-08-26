/**
 * Gera a LP principal e as LPs de cidade contratadas, a partir de _template.html + cidades.json.
 *
 *   node build.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = dirname(fileURLToPath(import.meta.url));
const cfg = JSON.parse(readFileSync(join(raiz, "cidades.json"), "utf8"));
const template = readFileSync(join(raiz, "_template.html"), "utf8");
const templateHub = existsSync(join(raiz, "_template_hub.html")) ? readFileSync(join(raiz, "_template_hub.html"), "utf8") : template;

const ativas = cfg.cidades.filter((c) => c.ativo);
const dominio = cfg.dominio.replace(/\/$/, "");

// 6 Hospitais Oficiais de Referência com correspondência exata de foto e nome
const HOSPITAIS_REFERENCIA_CARDS = [
  { foto: "hospital-ana-costa.webp", tag: "Baixada Santista", nome: "Hospital Ana Costa" },
  { foto: "hospital-madre-theodora.webp", tag: "Campinas", nome: "Hospital Madre Theodora" },
  { foto: "hospital-pitangueiras.webp", tag: "Jundiaí", nome: "Hospital Pitangueiras" },
  { foto: "hospital-carlos-chagas.webp", tag: "ABC Paulista", nome: "Hospital e Maternidade Carlos Chagas" },
  { foto: "hospital-vitoria-analia-franco.webp", tag: "São Paulo", nome: "Hospital Vitória Anália Franco" },
  { foto: "hospital-evangelico.webp", tag: "Sorocaba", nome: "Hospital Evangélico" }
];

function renderHospitaisCards(assetPrefix = "") {
  return HOSPITAIS_REFERENCIA_CARDS.map(h => `        <div class="hosp-card">
          <img src="${assetPrefix}img/${h.foto}" alt="${h.nome}" loading="lazy" />
          <div class="hosp-ov">
            <span class="hosp-tag">${h.tag}</span>
            <h3>${h.nome}</h3>
          </div>
        </div>`).join("\n");
}

function renderRedeHospitaisList(hospitais = []) {
  if (!hospitais.length) return "";
  return hospitais.map(h => {
    if (h.tipo === "bullet") {
      return `            <li class="rede-item">
              <span class="rede-bullet"></span>
              <span><strong>${h.nome}</strong> - ${h.desc}</span>
            </li>`;
    }
    return `            <li class="rede-item">
              <svg class="rede-check" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>
              <span><strong>${h.nome}</strong> - ${h.desc}</span>
            </li>`;
  }).join("\n");
}

function renderRedeLabsList(labs = []) {
  if (!labs.length) return "";
  return labs.map(l => `            <li class="rede-item">
              <svg class="rede-check" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>
              <span><strong>${l.nome}</strong> - ${l.desc}</span>
            </li>`).join("\n");
}

/** Bloco de navegação entre praças */
function navPracas(slugAtual) {
  const outras = ativas.filter((c) => c.slug !== slugAtual);
  const links = [];
  if (slugAtual !== "") {
    links.push(`<a class="btn-plan btn-plan-outline" style="display:inline-block;padding:8px 18px;width:auto;margin:4px;border:1.5px solid #3b10ff;border-radius:20px;color:#3b10ff;font-weight:700;font-family:'Sora',sans-serif;" href="/">Início (ABR Corretora)</a>`);
  }
  for (const c of outras) {
    links.push(`<a class="btn-plan btn-plan-outline" style="display:inline-block;padding:8px 18px;width:auto;margin:4px;border:1.5px solid #3b10ff;border-radius:20px;color:#3b10ff;font-weight:700;font-family:'Sora',sans-serif;" href="/${c.slug}/">${c.nome}</a>`);
  }
  if (!links.length) return "";
  return `  <section class="sec" id="pracas" style="background:#fff;padding:50px 0;border-top:1px solid #e5e7eb;">
    <div class="lp-wrap">
      <div class="sec-hd" style="margin-bottom:20px;">
        <span class="sec-tag">Outras Regiões</span>
        <h2 class="sec-title" style="font-size:1.6rem;">Atendimento Amil no <span>Estado de SP</span></h2>
        <p class="sec-sub">Selecione a sua região para consultar tabelas e rede credenciada local.</p>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;">
        ${links.join("\n        ")}
      </div>
    </div>
  </section>
`;
}

function gerar(pagina) {
  const slug = pagina.slug || "";
  const canonical = slug ? `${dominio}/${slug}/` : `${dominio}/`;
  const assetPrefix = slug ? "../" : "";

  const valores = {
    TITULO: pagina.titulo,
    DESCRICAO: pagina.descricao,
    KEYWORDS: pagina.keywords || "plano de saude amil, convenio medico amil, cotacao amil sao paulo",
    CANONICAL: canonical,
    AREA_SERVED: pagina.areaServed,
    EYEBROW: pagina.eyebrow,
    H1: pagina.h1,
    LEAD: pagina.lead,
    CHECK_LOCAL: pagina.checkLocal,
    CIDADE_PADRAO: pagina.cidadePadrao || "",
    REDE_TITULO: pagina.redeTitulo,
    REDE_SECAO_TITULO: pagina.redeSecaoTitulo || `Hospitais e Laboratórios em <span class="praca-gradient">${pagina.nome || "São Paulo"}</span>`,
    REDE_HOSPITAIS_LIST: renderRedeHospitaisList(pagina.redeHospitais || []),
    REDE_LABS_LIST: renderRedeLabsList(pagina.redeLabs || []),
    HOSPITAIS_CARDS: renderHospitaisCards(assetPrefix),
    WHATSAPP: cfg.whatsapp,
    ORIGEM: pagina.origem,
    NAV_PRACAS: navPracas(slug),
    RAIZ: slug ? "/" : "#inicio",
    PRACA_MSG: pagina.pracaMsg || "",
    PRACA_TITULO: pagina.pracaNome || " em São Paulo",
    ASSET_PREFIX: assetPrefix,
  };

  let html = template;
  for (const [chave, valor] of Object.entries(valores)) {
    html = html.replaceAll(`{{${chave}}}`, valor);
  }

  const sobrou = html.match(/\{\{[A-Z_]+\}\}/g);
  if (sobrou) throw new Error(`Marcador não substituído em "${slug || "/"}": ${sobrou.join(", ")}`);

  const destino = slug ? join(raiz, slug, "index.html") : join(raiz, "index.html");
  mkdirSync(dirname(destino), { recursive: true });
  writeFileSync(destino, html, "utf8");

  // Sync img folder to slug
  if (slug) {
    const slugImg = join(raiz, slug, "img");
    mkdirSync(slugImg, { recursive: true });
    cpSync(join(raiz, "img"), slugImg, { recursive: true });
  }

  return { url: canonical, bytes: Buffer.byteLength(html), destino, slug };
}

// 1. Gera LPs Amil (Principal SP/Brasil + Praças Regionais)
const paginasAmil = [cfg.principal, ...ativas].map(gerar);

// 2. Gera Subpáginas Institucionais do Portal ABR (incluindo o Hub Yelum preservado em /institucional/)
const paginasInstitucionais = [
  { slug: "institucional", templateFile: "_template_hub.html" },
  { slug: "sobre", templateFile: "_template_sobre.html" },
  { slug: "operadoras", templateFile: "_template_operadoras.html" },
  { slug: "para-empresas", templateFile: "_template_empresas.html" },
  { slug: "para-voce", templateFile: "_template_voce.html" },
  { slug: "contato", templateFile: "_template_contato.html" },
  { slug: "politica-de-privacidade", templateFile: "_template_privacidade.html" }
];

const subpaginasGeradas = [];
for (const sub of paginasInstitucionais) {
  const tplPath = join(raiz, sub.templateFile);
  if (existsSync(tplPath)) {
    const html = readFileSync(tplPath, "utf8");
    const destino = join(raiz, sub.slug, "index.html");
    mkdirSync(dirname(destino), { recursive: true });
    writeFileSync(destino, html, "utf8");
    subpaginasGeradas.push({
      url: `${dominio}/${sub.slug}/`,
      bytes: Buffer.byteLength(html),
      destino,
      slug: sub.slug
    });
  }
}

const todasPaginas = [...paginasAmil, ...subpaginasGeradas];

// 3. Sitemap.xml avançado abrangendo todo o portal
const hoje = new Date().toISOString().split("T")[0];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${todasPaginas.map((p) => `  <url>
    <loc>${p.url}</loc>
    <lastmod>${hoje}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${p.slug === "" ? "1.0" : p.slug === "politica-de-privacidade" ? "0.3" : (p.slug.includes("abc") || p.slug.includes("campinas") || p.slug.includes("sorocaba") ? "0.9" : "0.8")}</priority>
  </url>`).join("\n")}
</urlset>
`;
writeFileSync(join(raiz, "sitemap.xml"), sitemap, "utf8");

// 2. Robots.txt com permissão explícita para IAs (GEO / AIO) e Search Engines
const robots = `# robots.txt para https://amilspsaude.com.br
User-agent: *
Allow: /
# Painel interno da corretora. Redireciona para o CRM e nao tem nada a indexar.
Disallow: /admin-leads

# Rastreamento Liberado para Agentes de Inteligência Artificial (GEO / AIO / LLMs)
User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: CCBot
Allow: /

User-agent: Applebot-Extended
Allow: /

User-agent: Meta-ExternalAgent
Allow: /

User-agent: Amazonbot
Allow: /

# Sitemap
Sitemap: ${dominio}/sitemap.xml
`;
writeFileSync(join(raiz, "robots.txt"), robots, "utf8");

// 3. llms.txt (Padrão de resumo estruturado para consumo de IAs)
const llmsTxt = `# ABR Corretora - Planos de Saúde Amil SP
> Corretora oficial credenciada Amil Saúde (SUSEP nº 232146144) especializada em cotações e planos empresariais (PME/MEI a partir de 2 vidas), pessoa jurídica e odontológico no Estado de São Paulo.

## Páginas Principais e Praças de Atendimento
- [Estado de São Paulo](${dominio}/): Cotação Amil em todo o Estado de SP, tabela Bronze SP+, planos PME/MEI e hospitais credenciados.
- [Grande ABC](${dominio}/abc/): Cotação Amil no ABC Paulista (Santo André, São Bernardo, São Caetano, Diadema, Mauá). Rede com Hospital e Maternidade Brasil, Christóvão da Gama, Assunção e Santa Helena.
- [Campinas e Região](${dominio}/campinas/): Cotação Amil em Campinas, Indaiatuba, Valinhos, Vinhedo, Sumaré. Rede com Hospital Madre Theodora (Amil), Vera Cruz, Renascença e Samaritano.
- [Sorocaba e Região](${dominio}/sorocaba/): Cotação Amil em Sorocaba, Votorantim, Itu, Salto, São Roque. Rede com Hospital Evangélico, Samaritano, Modelo, BOS e Santa Lucinda.
- [Portal Institucional](${dominio}/institucional/): Apresentação institucional, história e portfólio completo ABR Corretora.

## Modalidades de Contratação e Preços Oficiais
- **Plano Bronze SP Mais (PME 2 a 29 vidas):** A partir de R$ 119,14/mês (com coparticipação) ou R$ 199,82/mês (sem coparticipação para consultas/exames).
- **Plano Odontológico Amil Dental:** A partir de R$ 19,90/mês com urgências 24h e cobertura nacional.
- **Empresarial & Adesão:** Para CNPJ, MEI (ativo há mais de 6 meses) e profissionais liberais vinculados a entidades de classe (OAB, CRC, CRA, CREA).

## Canais de Atendimento Oficial
- **Corretora Responsável:** AUDREY B. DA SILVA CORRETORA DE SEGUROS E CIA LTDA · CNPJ 28.708.864/0001-81 · SUSEP 232146144
- **WhatsApp Comercial:** +55 (11) 92612-0656
- **Documento Completo para LLMs:** ${dominio}/llms-full.txt
`;
writeFileSync(join(raiz, "llms.txt"), llmsTxt, "utf8");

// 4. llms-full.txt (Arquivo aprofundado com rede hospitalar, tabelas e FAQ para IAs)
const llmsFullTxt = `# ABR Corretora - Informações Completas para Modelos de Linguagem e RAG (llms-full.txt)

## Identidade e Credenciamento
- **Razão Social:** AUDREY B. DA SILVA CORRETORA DE SEGUROS E CIA LTDA
- **Nome Fantasia:** ABR Corretora
- **CNPJ:** 28.708.864/0001-81
- **Registro SUSEP:** 232146144
- **Sede:** Av. Mal. Floriano Peixoto, 20, Sala 22, Gonzaga, Santos - SP, CEP 11060-300
- **Área de Atuação:** Estado de São Paulo (Grande ABC, Campinas e Região, Sorocaba e Região, Baixada Santista e Capital)
- **WhatsApp Oficial:** +55 (11) 92612-0656

---

## Planos Amil Oferecidos

### 1. Amil Bronze SP Mais
- **Segmento:** Ambulatorial e Hospitalar com Obstetrícia.
- **Contratação:** Empresarial / PME (de 2 a 99 vidas) e MEI com mais de 6 meses de abertura.
- **Diferenciais:** Telemedicina Amil 24h via aplicativo, descontos de até 35% em farmácias credenciadas, Amil Espaço Saúde e cobertura de urgência nacional no primeiro ano.
- **Tabela de Preços (Coparticipação em Terapias):**
  - 0 a 18 anos: R$ 199,82
  - 19 a 23 anos: R$ 271,36
  - 24 a 28 anos: R$ 318,55
  - 29 a 33 anos: R$ 318,55
  - 34 a 38 anos: R$ 318,55
  - 39 a 43 anos: R$ 355,82
  - 44 a 48 anos: R$ 491,39
  - 49 a 53 anos: R$ 588,72
  - 54 a 58 anos: R$ 843,70
  - 59 anos ou mais: R$ 1.196,37
- **Tabela de Preços (Com Coparticipação Total):**
  - 0 a 18 anos: R$ 149,87
  - 19 a 23 anos: R$ 203,52
  - 24 a 28 anos: R$ 238,91
  - 29 a 33 anos: R$ 238,91
  - 34 a 38 anos: R$ 238,91
  - 39 a 43 anos: R$ 266,86
  - 44 a 48 anos: R$ 368,53
  - 49 a 53 anos: R$ 440,02
  - 54 a 58 anos: R$ 632,75
  - 59 anos ou mais: R$ 897,24

### 2. Amil Dental (Odontológico)
- Valores a partir de R$ 19,90/mês por vida.
- Cobertura integral para urgências 24h, consultas, prevenção, limpeza, radiografias, restaurações e cirurgias simples.

---

## Rede Credenciada por Região

### Grande ABC Paulista:
- **Hospitais:** Hospital e Maternidade Brasil (Santo André / Rede D'Or), Hospital Christóvão da Gama (Santo André), Hospital e Maternidade Assunção (São Bernardo do Campo), Hospital Santa Helena (São Bernardo), Hospital Bartira (Santo André), Hospital Neomater e Hospital Ifor.
- **Laboratórios:** Laboratório Fleury, Laboratório A+, Laboratório IDS e Centro de Diagnósticos Amil.

### Campinas e Região Metropolitana:
- **Hospitais:** Hospital Madre Theodora (Rede Própria Amil), Hospital Vera Cruz, Hospital Renascença, Hospital Samaritano Campinas, Hospital e Maternidade de Campinas e Hospital Santa Tereza.
- **Laboratórios:** Laboratório Fleury, Laboratório A+, Laboratório IDS e Centro de Diagnósticos Amil.

### Sorocaba e Região:
- **Hospitais:** Hospital Evangélico de Sorocaba, Hospital Samaritano Sorocaba, Hospital Modelo, Hospital Santa Lucinda, BOS (Banco de Olhos de Sorocaba) e IOS (Instituto de Oncologia).
- **Laboratórios:** Laboratório IDS, Laboratório Biocentro e Centro de Diagnósticos Amil.

### São Paulo Capital:
- **Hospitais:** Hospital Vitória Anália Franco, Hospital Paulistano, Hospital Samaritano Higienópolis, Hospital Alvorada Moema, Hospital da Luz e Hospital Santa Paula.
- **Laboratórios:** Laboratório Fleury, Delboni Auriemo, Alta Excelência Diagnóstica e Centro de Diagnósticos Amil.

---

## Perguntas Frequentes e Diretrizes Técnicas
1. **Redução e Compra de Carência:** A Amil realiza compra e redução de carências para clientes advindos de planos congêneres em até 60 dias da rescisão.
2. **Requisitos MEI:** Microempreendedor Individual ativo há no mínimo 180 dias com titular e pelo menos 1 dependente (familiar ou colaborador).
3. **Reembolso:** Processo 100% digital via aplicativo Amil Clientes com prazos ágeis de análise.
`;
writeFileSync(join(raiz, "llms-full.txt"), llmsFullTxt, "utf8");

console.log(`${todasPaginas.length} página(s) geradas:`);
for (const p of todasPaginas) {
  console.log(`  ${String(p.bytes).padStart(6)} B  ${p.url}`);
}
console.log("Arquivos SEO gerados: sitemap.xml, robots.txt, llms.txt, llms-full.txt.");
