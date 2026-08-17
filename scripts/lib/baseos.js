'use strict';

/**
 * BaseOS — funções compartilhadas pelos scripts.
 *
 * Só entra aqui o que é puro (entra string, sai string) ou leitura simples de
 * configuração. Efeito colateral — imprimir, gravar arquivo, sair com código —
 * fica em quem chama. É o que torna essas funções testáveis, e todas as que
 * moram aqui já tiveram regressão em produção pelo menos uma vez.
 */

const fs = require('fs');
const path = require('path');

// role = o que esta cópia é. profile = que tipo de trabalho ela organiza.
// São eixos independentes: um workspace de cliente pode ser de marketing ou de
// produto digital. Os nomes de perfil vêm do ROADMAP, que já os fixou — só
// entram aqui conforme ganham implementação ("consultoria" ainda não tem).
const PAPEIS = ['template', 'client', 'product'];
const PERFIS = ['marketing', 'produto-digital'];

// ---------- manifesto ----------

// Config ausente ou inválida não derruba o script: quem chama decide o que fazer
// com um objeto vazio, e papel()/perfil() caem no padrão.
function lerConfig(rootDir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(rootDir, 'baseos.config.json'), 'utf8'));
  } catch (err) {
    return {};
  }
}

// Workspace sem o campo é workspace criado antes do manifesto existir — trata
// como template/marketing, que é o comportamento que ele já tinha.
function papel(config) {
  return PAPEIS.includes(config && config.role) ? config.role : 'template';
}

function perfil(config) {
  return PERFIS.includes(config && config.profile) ? config.profile : 'marketing';
}

// ---------- conteúdo de memória ----------

// Uma linha é "estrutura do template" (não conteúdo real) se, depois de remover
// título, citação, marcador de lista, rótulo em negrito e exemplo em itálico, não
// sobra nada. Cobre "**Nome:**" solto e "- **Site:** *(ex: ...)*".
// Comentário HTML e bloco de código cercado são instrução pra quem preenche —
// sem descartar os dois, o modelo de entrada do decisoes.md conta como preenchido.
function hasRealContent(conteudo) {
  const semComentarios = conteudo
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^```[\s\S]*?^```/gm, '');

  return semComentarios.split('\n').some(rawLine => {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#') || line.startsWith('>')) return false;
    if (line.startsWith('|')) return false; // linha de tabela vazia é esqueleto
    const stripped = line
      .replace(/^-\s*/, '')
      .replace(/\*\*[^*]+:\*\*/g, '')
      .replace(/\*\([^)]*\)\*/g, '')
      .replace(/[|:\-\s]/g, '')
      .trim();
    return stripped !== '';
  });
}

// Preenche um rótulo de _memoria/empresa.md só quando ele ainda está vazio.
// A âncora de fim de linha é o que impede a segunda execução de produzir
// "- **Nome:** Acme Acme"; o marcador de lista opcional é o formato real do
// template; o \r cobre arquivo com final de linha do Windows.
// Devolve { conteudo, gravado } — a mensagem é decisão de quem chama.
function preencherCampo(conteudo, rotulo, valor) {
  const vazio = new RegExp(`^([ \\t]*(?:[-*][ \\t]+)?\\*\\*${rotulo}:\\*\\*)[ \\t]*(\\r?)$`, 'm');
  if (!vazio.test(conteudo)) return { conteudo, gravado: false };
  // Função em vez de string no replace: nome de cliente pode conter "$" (R$, S&P)
  // e "$&" viraria substituição de padrão. O grupo 2 devolve o \r que veio.
  const atualizado = conteudo.replace(vazio, (_m, rot, cr) => `${rot} ${valor}${cr}`);
  return { conteudo: atualizado, gravado: true };
}

// ---------- índice de skills ----------

// Conteúdo entre <!-- BASEOS:SKILLS:INICIO --> e <!-- BASEOS:SKILLS:FIM -->.
// null = o arquivo não tem o bloco. Sem o marcador, uma menção solta a /seo na
// prosa contaria como cobertura do índice.
function extrairBloco(texto) {
  const m = texto.match(/<!--\s*BASEOS:SKILLS:INICIO\s*-->([\s\S]*?)<!--\s*BASEOS:SKILLS:FIM\s*-->/);
  return m ? m[1] : null;
}

module.exports = {
  PAPEIS,
  PERFIS,
  lerConfig,
  papel,
  perfil,
  hasRealContent,
  preencherCampo,
  extrairBloco,
};
