#!/usr/bin/env node

/**
 * BaseOS — Verificação de integridade do workspace.
 *
 * Uso:
 *   npm run verificar              alerta quebra integridade (exit 1); memória vazia só avisa
 *   npm run verificar -- --estrito memória vazia também falha — usar em workspace de cliente
 *
 * Dois níveis, de propósito: num template recém-clonado a memória em branco é o estado
 * correto, e um exit code que é sempre 1 vira ruído que ninguém lê. ALERTA é integridade
 * quebrada; PENDENTE é campo que ainda falta preencher.
 */

const fs = require('fs');
const path = require('path');
const {
  hasRealContent,
  extrairBloco,
  lerConfig,
  papel,
  classificarRepositorio,
  pluginAtivo,
  capacidades,
  projetos,
  validarRegistry,
} = require('./lib/baseos');
const {
  analisarSeguranca,
  analisarContexto,
  contarPendentes,
} = require('./lib/governance');
const { lerCatalogo, validarCatalogo } = require('./lib/blueprints');
const { syntaxCheck } = require('./lib/engineering');

const rootDir = path.resolve(__dirname, '..');
const estrito = process.argv.includes('--estrito');

const config = lerConfig(rootDir);
const ROLE = papel(config);
const CAPS = capacidades(config);
const PROJECTS = projetos(config);

// Só o template precisa dos arquivos do produto (README, manual, package.json).
// Num workspace de cliente esses arquivos são removidos de propósito.
const ehTemplate = ROLE === 'template';

let alertas = 0;
let pendencias = 0;

// A segunda linha é obrigatória por decisão: quem lê o relatório não é
// desenvolvedor. Alerta sem "o que fazer" trava o usuário na mesma tela.
function registrar(nivel, msg, comoResolver) {
  if (nivel === 'ALERTA') alertas++;
  else pendencias++;
  console.log(`  [${nivel}] ${msg}`);
  if (comoResolver) console.log(`          → ${comoResolver}`);
}

function ok(msg) {
  console.log(`  [OK] ${msg}`);
}

function info(msg) {
  console.log(`  [INFO] ${msg}`);
}

function ler(relPath) {
  const full = path.join(rootDir, relPath);
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : null;
}

function checarMemoriaPendente() {
  const content = ler('_memoria/pendentes.md');
  if (content === null) {
    registrar('ALERTA', 'Fila de memória (_memoria/pendentes.md) não encontrada.',
      'recupere o arquivo pelo /atualizar-baseos; ele impede inferências de entrarem direto na memória.');
    return;
  }
  try {
    const count = contarPendentes(content);
    if (count > 0) {
      registrar('PENDENTE', `${count} aprendizado(s) aguardando aprovação humana.`,
        'rode "npm run memoria -- listar" e aprove ou rejeite cada entrada.');
    } else {
      ok('Fila de memória existe e não tem aprendizados aguardando decisão.');
    }
  } catch (error) {
    registrar('ALERTA', `Fila de memória está corrompida: ${error.message}`,
      'não promova entradas; restaure o formato a partir do template e revise o histórico.');
  }
}

function checarGovernanca() {
  const security = analisarSeguranca(rootDir);
  if (security.findings.length === 0) {
    ok(`scanner de segurança auditou ${security.scannedFiles} arquivo(s) sem achados.`);
  } else {
    for (const finding of security.findings) {
      const level = finding.severity === 'ALERTA' ? 'ALERTA' : 'PENDENTE';
      registrar(level, `${finding.id} em ${finding.file}:${finding.line} — ${finding.message}`,
        finding.remediation);
    }
  }

  // ADR 0006: ausência e desligamento já saem acima como achado do scanner; aqui só
  // se confirma o estado bom, para a linha não sumir do relatório quando está tudo certo.
  if (!security.findings.some(finding => /^SEG_HOOK/.test(finding.id)) && ler('.claude/settings.json') !== null) {
    ok('hooks de enforcement ativos: quarentena de memória e checkpoint de publicação.');
  }

  const context = analisarContexto(rootDir);
  for (const [name, budget] of Object.entries(context.harnesses)) {
    if (budget.status === 'OK') {
      ok(`contexto ${name}: ~${budget.estimatedTokens} tokens (${context.formula}).`);
    } else {
      registrar(budget.status === 'ALERTA' ? 'ALERTA' : 'PENDENTE',
        `contexto ${name}: ~${budget.estimatedTokens} tokens, acima do limite de ${budget.status.toLowerCase()}.`,
        'reduza instruções sempre carregadas ou mova procedimentos específicos para skills sob demanda.');
    }
  }
  console.log(`  [INFO] Sob demanda: ${context.onDemand.skills} skill(s), ` +
    `${context.onDemand.agents} agente(s), ${context.onDemand.mcpServers} MCP(s); não somados ao contexto base.`);
}

// Sensor de sintaxe do núcleo (V6.0): script do BaseOS com erro de sintaxe só
// aparece quando alguém roda aquele comando — às vezes semanas depois do sync.
function checarSintaxe() {
  if (!fs.existsSync(path.join(rootDir, 'scripts'))) return;
  const { checked, failures } = syntaxCheck(path.join(rootDir, 'scripts'));
  for (const failure of failures) {
    registrar('ALERTA', `erro de sintaxe em scripts/${failure.file.replace(/\\/g, '/')}: ${failure.message}`,
      'o comando que usa esse script vai quebrar ao rodar. Corrija o arquivo ou recupere-o do template com /atualizar-baseos.');
  }
  if (!failures.length) ok(`sintaxe válida nos ${checked} arquivo(s) JavaScript de scripts/.`);
}

function checarBlueprints() {
  try {
    const catalogo = lerCatalogo(rootDir);
    const resultado = validarCatalogo(catalogo, rootDir);
    if (!resultado.ok) {
      resultado.erros.forEach(erro => registrar('ALERTA', `catálogo de projetos: ${erro}`,
        'restaure templates/project-blueprints a partir do template BaseOS.'));
      return;
    }
    ok(`catálogo de projetos: ${Object.keys(catalogo.blueprints).join(', ')}.`);
  } catch (error) {
    registrar('ALERTA', `catálogo de projetos indisponível: ${error.message}`,
      'restaure templates/project-blueprints e scripts/lib/blueprints.js.');
  }
}

// nivelSeVazio permite marcar um arquivo cujo estado vazio é legítimo: o
// _memoria/decisoes.md nasce em branco por decisão do /instalar e só cresce
// quando o /reuniao registra a primeira decisão. Cobrá-lo faria uma instalação
// correta falhar no --estrito.
function checkFile(relPath, label, nivelSeVazio = 'PENDENTE') {
  const fullPath = path.join(rootDir, relPath);
  if (!fs.existsSync(fullPath)) {
    registrar('ALERTA', `${label} (${relPath}) não encontrado.`);
    return;
  }
  const content = fs.readFileSync(fullPath, 'utf8');
  if (fullPath.endsWith('.json')) {
    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch (err) {
      registrar('ALERTA', `${label} (${relPath}) está com a formatação quebrada.`,
        `abra o arquivo e procure vírgula sobrando ou aspas faltando. Detalhe técnico: ${err.message}`);
      return;
    }
    if (relPath === 'baseos.config.json') {
      const placeholders = [
        ['nomeAgencia', parsed.nomeAgencia],
        ['suporteEmail', parsed.suporteEmail],
      ];
      const naoConfigurado = placeholders.filter(([, valor]) => typeof valor !== 'string' || !valor.trim());
      if (naoConfigurado.length > 0) {
        registrar('PENDENTE', `${label} (${relPath}) ainda com valor(es) de exemplo: ${naoConfigurado.map(([campo]) => campo).join(', ')}.`,
          'são os dados da sua agência. Rode /instalar, que ele pergunta e preenche.');
        return;
      }
    }
    ok(`${label} (${relPath})`);
    return;
  }
  if (hasRealContent(content)) {
    ok(`${label} (${relPath})`);
  } else if (nivelSeVazio === 'INFO') {
    console.log(`  [INFO] ${label} (${relPath}) ainda sem registros — estado válido.`);
  } else {
    registrar(nivelSeVazio, `${label} (${relPath}) ainda está em branco.`,
      'rode /instalar para preencher numa entrevista, ou edite o arquivo à mão.');
  }
}

// ---------- índice de skills ----------

function skillsInstaladas() {
  const dir = path.join(rootDir, '.claude', 'skills');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(n => fs.statSync(path.join(dir, n)).isDirectory())
    .sort();
}

// undefined = arquivo não existe; null = existe mas não tem o bloco.
function blocoMarcado(relPath) {
  const content = ler(relPath);
  return content === null ? undefined : extrairBloco(content);
}

function checarIndice(relPath, padrao, nivel) {
  const bloco = blocoMarcado(relPath);
  if (bloco === undefined) {
    // Arquivo ausente respeita o nível pedido: README e manual somem de
    // propósito num workspace de cliente, e cobrá-los ali seria falso alerta.
    registrar(nivel, `${relPath} não encontrado.`,
      'se esse arquivo deveria existir, recupere-o do template pelo /atualizar-baseos.');
    return;
  }
  if (bloco === null) {
    registrar(nivel, `${relPath} está sem a marcação que delimita a lista de skills.`,
      'a lista precisa ficar entre <!-- BASEOS:SKILLS:INICIO --> e <!-- BASEOS:SKILLS:FIM -->.');
    return;
  }
  const citadas = new Set([...bloco.matchAll(padrao)].map(m => m[1]));
  const reais = skillsInstaladas();
  const faltando = reais.filter(s => !citadas.has(s));
  const fantasmas = [...citadas].filter(s => !reais.includes(s));
  if (faltando.length) {
    registrar(nivel, `${relPath}: skill(s) instalada(s) que não aparecem na lista: ${faltando.join(', ')}`,
      'skill fora da lista não é encontrada por Codex, Gemini nem Antigravity. Peça pra IA registrar cada uma.');
  }
  if (fantasmas.length) {
    registrar(nivel, `${relPath}: skill(s) citada(s) na lista que não estão instaladas: ${fantasmas.join(', ')}`,
      'ou a skill foi removida e a linha ficou, ou o nome está escrito errado.');
  }
  if (!faltando.length && !fantasmas.length) ok(`${relPath} — índice cobre as ${reais.length} skills.`);
}

function checarSkills() {
  const skills = skillsInstaladas();
  if (skills.length === 0) {
    registrar('ALERTA', '.claude/skills/ está vazio ou não existe.');
    return;
  }
  let quebradas = 0;
  for (const nome of skills) {
    const rel = `.claude/skills/${nome}/SKILL.md`;
    const content = ler(rel);
    if (content === null) {
      registrar('ALERTA', `${rel} não encontrado — a pasta existe sem o procedimento.`);
      quebradas++;
      continue;
    }
    const fm = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fm) {
      registrar('ALERTA', `a skill "${nome}" está sem o cabeçalho de identificação.`,
        `o arquivo ${rel} precisa começar com um bloco entre duas linhas "---", contendo name e description.`);
      quebradas++;
      continue;
    }
    const nomeDeclarado = (fm[1].match(/^name:\s*(\S+)/m) || [])[1];
    if (nomeDeclarado !== nome) {
      registrar('ALERTA', `a skill "${nome}" se identifica como "${nomeDeclarado || '(nada)'}".`,
        `no cabeçalho de ${rel}, o campo name tem que ser igual ao nome da pasta.`);
      quebradas++;
    }
    // description aceita valor na mesma linha ou bloco dobrado (>) nas linhas seguintes
    const desc = fm[1].match(/^description:\s*(>[-+]?)?[ \t]*(.*)$([\s\S]*)/m);
    const temTexto = desc && (desc[2].trim() !== '' || /^\s+\S/m.test(desc[3] || ''));
    if (!temTexto) {
      registrar('ALERTA', `a skill "${nome}" não diz quando deve ser usada.`,
        `preencha o campo description em ${rel} com as frases que devem acioná-la — sem isso ela nunca dispara.`);
      quebradas++;
    }
  }
  if (quebradas === 0) ok(`${skills.length} skills com frontmatter válido.`);
  checarMetodo();
}

function checarManifestoV2() {
  if (CAPS.erros.length) {
    CAPS.erros.forEach(erro => registrar('ALERTA', erro, 'corrija o campo "capabilities" em baseos.config.json.'));
  } else {
    ok(`capabilities ativas: ${CAPS.ativas.join(', ')}${CAPS.origem === 'profile' ? ' (compatibilidade v1)' : ''}.`);
  }
  PROJECTS.erros.forEach(erro => registrar('ALERTA', erro, 'corrija o campo "projects" em baseos.config.json.'));

  const registryRaw = ler('baseos.registry.json');
  if (registryRaw === null) {
    registrar('ALERTA', 'baseos.registry.json não encontrado.', 'recupere o arquivo pelo /atualizar-baseos.');
    return;
  }
  try {
    const result = validarRegistry(JSON.parse(registryRaw), skillsInstaladas());
    if (result.ok) ok(`registry cobre as ${result.skills.length} skills instaladas.`);
    else result.erros.forEach(erro => registrar('ALERTA', erro, 'corrija baseos.registry.json ou a pasta .claude/skills/.'));
  } catch (err) {
    registrar('ALERTA', `baseos.registry.json inválido: ${err.message}`, 'corrija a formatação JSON.');
  }
}

// O superpowers pode complementar o método de desenvolvimento (TDD, depuração
// sistemática, revisão), mas é opcional e não é instalado pelo bootstrap. Ausente,
// nada quebra — as skills próprias cobrem o essencial. Lê o settings.json do usuário
// em vez de chamar o CLI: o verificar roda o tempo todo e não pode ficar lento.
function checarMetodo() {
  const os = require('os');
  let cfg = {};
  try {
    cfg = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.claude', 'settings.json'), 'utf8'));
  } catch (err) { /* sem settings do usuário — trata como ausente */ }

  if (pluginAtivo(cfg.enabledPlugins, 'superpowers')) {
    ok('método de desenvolvimento ativo no assistente (superpowers).');
  } else {
    info('extensão opcional superpowers não detectada; as skills nativas do BaseOS permanecem ativas.');
  }
}

// ---------- versão ----------

// package.json é material do produto e só o template responde por ele. Num
// workspace de cliente o sync atualiza a versão do config sem tocar no pacote —
// de propósito — e comparar os dois acusaria divergência em todo cliente atualizado.
function checarVersao() {
  const versao = config.versaoBaseOS;
  if (!versao) {
    registrar('ALERTA', 'o baseos.config.json não diz qual versão do BaseOS é esta.',
      'acrescente o campo "versaoBaseOS" ao arquivo, ou rode /atualizar-baseos.');
    return;
  }

  if (!ehTemplate) {
    ok(`versão ${versao}.`);
    return;
  }

  const fontes = [];
  let divergente = null;

  const pkgBruto = ler('package.json');
  if (pkgBruto !== null) {
    try {
      const pkg = JSON.parse(pkgBruto);
      fontes.push('package.json');
      if (pkg.version !== versao) divergente = `package.json diz ${pkg.version}`;
    } catch (err) {
      registrar('ALERTA', 'o package.json está com a formatação quebrada.',
        `abra o arquivo e procure vírgula sobrando ou aspas faltando. Detalhe técnico: ${err.message}`);
      return;
    }
  }

  if (divergente) {
    registrar('ALERTA', `a versão não bate entre os arquivos: config diz ${versao}, ${divergente}.`,
      'deixe todos com o mesmo número — a fonte é o campo "versaoBaseOS" do baseos.config.json.');
    return;
  }
  ok(`versão ${versao}${fontes.length ? ' — consistente com ' + fontes.join(' e ') : ''}.`);
}

// ---------- contexto por agente e higiene ----------

function checarContextoDeAgentes() {
  for (const arq of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) {
    if (ler(arq) === null) {
      registrar('ALERTA', `${arq} não está aqui — o agente que lê esse arquivo trabalha sem as instruções do BaseOS.`,
        'recupere o arquivo do template com /atualizar-baseos.');
    } else ok(arq);
  }
}

function checarHigiene() {
  const claudeIgnore = ler('.claudeignore');
  const geminiIgnore = ler('.geminiignore');
  if (claudeIgnore === null || geminiIgnore === null) {
    registrar('PENDENTE', 'falta o .claudeignore ou o .geminiignore.',
      'os dois listam as pastas que a IA não precisa ler. Recupere pelo /atualizar-baseos.');
  } else if (claudeIgnore !== geminiIgnore) {
    registrar('PENDENTE', 'o .claudeignore e o .geminiignore estão diferentes.',
      'um agente vai ler o que o outro ignora. Deixe os dois com o mesmo conteúdo.');
  } else {
    ok('.claudeignore e .geminiignore idênticos.');
  }

  const gitignore = ler('.gitignore') || '';
  if (!gitignore.includes('.baseos-backup/')) {
    registrar('PENDENTE', 'as pastas de backup do BaseOS estão entrando no histórico.',
      'acrescente a linha ".baseos-backup/" ao arquivo .gitignore.');
  } else {
    ok('.gitignore cobre os backups do BaseOS.');
  }
}

// ---------- execução ----------

console.log('\n======================================================');
console.log('BaseOS — Verificação de integridade' + (estrito ? ' (modo estrito)' : ''));
console.log(`Workspace: ${ROLE} · capabilities: ${CAPS.ativas.join(', ') || 'inválidas'}`);
console.log('======================================================\n');

console.log('1. Memória do cliente (_memoria/) e identidade:');
checkFile('_memoria/projeto.md', 'Projeto & Resultado');
checkFile('_memoria/empresa.md', 'Empresa & Negócio', CAPS.ativas.includes('marketing') ? 'PENDENTE' : 'INFO');
checkFile('_memoria/mercado.md', 'Mercado & Concorrência', CAPS.ativas.includes('marketing') ? 'PENDENTE' : 'INFO');
checkFile('_memoria/preferencias.md', 'Preferências & Tom de Voz');
checkFile('_memoria/estrategia.md', 'Estratégia & Foco Atual');
checkFile('_memoria/decisoes.md', 'Decisões Registradas', 'INFO');
checkFile('_memoria/stack.md', 'Stack & Ferramentas');
checkFile('_memoria/alegacoes.md', 'Alegações Comprovadas', CAPS.ativas.includes('marketing') ? 'PENDENTE' : 'INFO');
checkFile('identidade/design-guide.md', 'Guia Visual');
checarMemoriaPendente();

console.log('\n2. Configuração e instruções de agente:');
checkFile('baseos.config.json', 'Configuração White Label');
checarBlueprints();
checkFile('baseos.schema.json', 'Schema do manifesto');
checarContextoDeAgentes();

console.log('\n3. Skills instaladas:');
checarSkills();
checarManifestoV2();

console.log('\n4. Índice de skills por arquivo de contexto:');
checarIndice('AGENTS.md', /\.claude\/skills\/([a-z0-9-]+)\/SKILL\.md/g, 'ALERTA');
checarIndice('CLAUDE.md', /`\/([a-z0-9-]+)`/g, 'ALERTA');
// README é material do produto — o /instalar o remove do workspace do cliente.
// Conferir a lista dele só faz sentido no template.
if (ehTemplate) {
  checarIndice('README.md', /`\/([a-z0-9-]+)`/g, 'PENDENTE');
}

console.log('\n5. Versão:');
checarVersao();

console.log('\n6. Higiene do repositório:');
checarHigiene();

console.log('\n7. Governança do harness:');
checarGovernanca();
checarSintaxe();

// Um workspace pode ser marketing e produto digital ao mesmo tempo — a agência que
// cuida da campanha do cliente e também constrói a aplicação dele. Por isso a checagem
// olha o que existe em vez de olhar o perfil: pasta com conteúdo é cobrada, pasta vazia
// não vira alerta sobre algo que aquele cliente não faz.
{
  console.log('\n8. Projetos web em sites/:');
  const sitesDir = path.join(rootDir, 'sites');
  if (fs.existsSync(sitesDir)) {
    const sites = fs.readdirSync(sitesDir).filter(f => fs.statSync(path.join(sitesDir, f)).isDirectory());
    if (sites.length === 0) {
      console.log('  [INFO] Nenhum site/LP criado ainda.');
    } else {
      sites.forEach(siteName => {
        const sitePath = path.join(sitesDir, siteName);
        const hasIndex = fs.existsSync(path.join(sitePath, 'index.html')) || fs.existsSync(path.join(sitePath, 'src/index.html'));
        if (hasIndex) ok(`site '${siteName}' possui index.html.`);
        else {
          registrar('ALERTA', `o site '${siteName}' não tem página inicial.`,
            `todo site precisa de um index.html em sites/${siteName}/ para o Cloudflare Pages publicar.`);
        }
      });
    }
  } else {
    console.log('  [INFO] Pasta sites/ não existe.');
  }
}

// Produto digital: o código mora fora do workspace, que guarda a inteligência —
// spec, decisão de arquitetura, release. O que se verifica aqui é se os dois lados
// continuam ligados: workspace apontando para repositório que não existe mais é o
// jeito mais comum de a memória virar ficção.
{
  console.log('\n9. Produto digital:');
  const conta = (pasta) => {
    const dir = path.join(rootDir, pasta);
    if (!fs.existsSync(dir)) return 0;
    return fs.readdirSync(dir).filter(f => f.endsWith('.md')).length;
  };
  const specs = conta('specs');
  const adrs = conta('adrs');
  const releases = conta('releases');

  if (ehTemplate) {
    console.log(`  [INFO] Template com ${specs} spec(s) e ${adrs} ADR(s) internas; o bootstrap da cópia remove esses documentos.`);
  } else if (PROJECTS.itens.length === 0 && specs === 0 && adrs === 0 && releases === 0) {
    console.log('  [INFO] Nenhuma frente de produto digital neste workspace.');
  } else {
    console.log(`  [INFO] ${PROJECTS.itens.length} projeto(s), ${specs} spec(s), ${adrs} ADR(s), ${releases} release(s).`);

    if (PROJECTS.itens.length === 0) {
      registrar('PENDENTE', 'há material de produto digital, mas nenhum repositório apontado.',
        'adicione um item em "projects" no baseos.config.json com o caminho ou a URL do código. ' +
        'Sem isso o workspace guarda spec de um produto que ninguém sabe onde fica.');
    } else {
      for (const project of PROJECTS.itens) {
        const apontamento = classificarRepositorio(project.root);
        if (apontamento.tipo === 'url') {
          ok(`projeto '${project.id}' aponta para ${apontamento.valor}.`);
        } else {
          const projectPath = path.isAbsolute(apontamento.valor)
            ? apontamento.valor
            : path.resolve(rootDir, apontamento.valor);
          if (fs.existsSync(projectPath)) ok(`projeto '${project.id}' encontrado em ${projectPath}.`);
          else registrar('ALERTA', `o root do projeto '${project.id}' não existe: ${projectPath}`,
            'corrija projects[].root ou remova o projeto se ele saiu de escopo.');
        }
      }
    }

    if (specs > 0 && adrs === 0) {
      registrar('PENDENTE', 'há spec mas nenhuma decisão de arquitetura registrada.',
        'toda escolha cara de reverter — banco, framework, autenticação — devia virar uma ADR ' +
        'com /adr. Sem isso a discussão volta inteira daqui a três meses.');
    }
  }
}

console.log('\n======================================================');
if (alertas === 0 && pendencias === 0) {
  console.log('VERIFICAÇÃO OK — integridade e conteúdo em dia.');
} else {
  if (alertas) console.log(`${alertas} ALERTA(S) de integridade — corrigir antes de entregar.`);
  if (pendencias) {
    console.log(`${pendencias} PENDÊNCIA(S) de preenchimento` +
      (estrito ? ' — modo estrito: contam como falha.' : ' — normal num template ainda não instalado.'));
  }
}
console.log('======================================================\n');

process.exitCode = (alertas > 0 || (estrito && pendencias > 0)) ? 1 : 0;
