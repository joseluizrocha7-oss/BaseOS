'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {
  detectarGatesNode,
  resolverRoot,
  montarPlanoProjeto,
  executarPlano,
} = require('./engineering');

test('gates mínimos ausentes invalidam plano Node', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-eng-'));
  fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ scripts: { test: 'node --test' } }));
  const p = montarPlanoProjeto(tmp, {id:'app', root:'.', type:'software'});
  assert.equal(p.executable, false);
  assert.deepEqual(p.missingGates, ['lint','build']);
});

test('runner interrompe falha e restringe ambiente e recursos', () => {
  process.env.BASEOS_SYNTHETIC_SECRET = 'sensitive';
  let count = 0;
  const r = executarPlano({id:'a',cwd:process.cwd(),gates:{test:['node'],build:['node']}}, (cmd,args,opts) => {
    count++;
    assert.equal(opts.env.BASEOS_SYNTHETIC_SECRET, undefined);
    assert.ok(opts.timeout > 0); assert.ok(opts.maxBuffer > 0);
    return {status:1};
  });
  delete process.env.BASEOS_SYNTHETIC_SECRET;
  assert.equal(count,1); assert.equal(r.gates[1].status,'skipped');
});

test('evidência detecta arquivo novo e adulteração', () => {
  const eng = require('./engineering');
  assert.equal(typeof eng.createEvidence, 'function');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-eng-'));
  fs.writeFileSync(path.join(tmp,'baseos.config.json'),'{}');
  const e = eng.createEvidence(tmp, [], [{ok:true,status:'passed',requiredGates:['test'],gates:[{name:'test',status:'passed',exitCode:0}]}]);
  assert.equal(eng.checkEvidence(tmp,e).ok,true);
  e.results[0].ok=false;
  assert.equal(eng.checkEvidence(tmp,e).ok,false);
  const e2 = eng.createEvidence(tmp, [], []);
  fs.writeFileSync(path.join(tmp,'new.js'),'new');
  assert.equal(eng.checkEvidence(tmp,e2).ok,false);
});

test('engineering adapter: módulo existe', () => {
  assert.equal(fs.existsSync(path.join(__dirname, 'engineering.js')), true);
});

test('engineering adapter: expõe descoberta, resolução, plano e execução', () => {
  assert.equal(typeof detectarGatesNode, 'function');
  assert.equal(typeof resolverRoot, 'function');
  assert.equal(typeof montarPlanoProjeto, 'function');
  assert.equal(typeof executarPlano, 'function');
});

test('detecção Node inclui somente gates que existem, na ordem estável', () => {
  const gates = detectarGatesNode({ scripts: {
    build: 'vite build', test: 'node --test', lint: 'eslint .', dev: 'vite',
  } }, 'npm');
  assert.deepEqual(Object.keys(gates), ['lint', 'test', 'build']);
  assert.deepEqual(gates.test, ['npm', 'run', 'test']);
});

test('resolverRoot mantém URL informativa e resolve caminho relativo', () => {
  assert.equal(resolverRoot('C:\\work', 'https://example.com/app').kind, 'remote');
  const local = resolverRoot('C:\\work', 'apps/app');
  assert.equal(local.kind, 'local');
  assert.equal(local.path, path.resolve('C:\\work', 'apps/app'));
});

test('plano Node detecta package scripts e comando declarado prevalece', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-eng-'));
  fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ scripts: {
    test: 'node --test', build: 'vite build',
  } }));
  const plano = montarPlanoProjeto(tmp, {
    id: 'app', type: 'software', root: '.', commands: { test: ['node', 'custom-test.js'] },
  }, 'linux');
  assert.equal(plano.stack, 'node');
  assert.deepEqual(plano.gates.test, ['node', 'custom-test.js']);
  assert.deepEqual(plano.gates.build, ['npm', 'run', 'build']);
});

test('projeto com dependências e lockfile ganha gate audit padrão, primeiro', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-eng-'));
  fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({
    dependencies: { express: '^4.19.0' },
    scripts: { test: 'node --test', build: 'vite build' },
  }));
  fs.writeFileSync(path.join(tmp, 'package-lock.json'), '{}');
  const plano = montarPlanoProjeto(tmp, { id: 'app', type: 'software', root: '.' }, 'linux');
  assert.deepEqual(plano.gates.audit, ['npm', 'audit', '--audit-level=high']);
  const nomes = Object.keys(plano.gates);
  assert.equal(nomes[0], 'audit');
});

test('sem lockfile ou sem dependências não há gate audit', () => {
  const semLock = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-eng-'));
  fs.writeFileSync(path.join(semLock, 'package.json'), JSON.stringify({
    dependencies: { express: '^4.19.0' }, scripts: { test: 'node --test' },
  }));
  assert.match(montarPlanoProjeto(semLock, { id: 'a', type: 'software', root: '.' }, 'linux').error, /lockfile/);

  const semDeps = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-eng-'));
  fs.writeFileSync(path.join(semDeps, 'package.json'), JSON.stringify({ scripts: { test: 'node --test' } }));
  fs.writeFileSync(path.join(semDeps, 'package-lock.json'), '{}');
  assert.equal(montarPlanoProjeto(semDeps, { id: 'b', type: 'software', root: '.' }, 'linux').gates.audit, undefined);
});

test('script npm audit do projeto e commands.audit são bloqueados', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-eng-'));
  fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({
    dependencies: { express: '^4.19.0' },
    scripts: { audit: 'melhor-auditor', test: 'node --test' },
  }));
  fs.writeFileSync(path.join(tmp, 'package-lock.json'), '{}');
  const porScript = montarPlanoProjeto(tmp, { id: 'app', type: 'software', root: '.' }, 'linux');
  assert.match(porScript.error, /audit/);

  const porCommand = montarPlanoProjeto(tmp, {
    id: 'app', type: 'software', root: '.', commands: { audit: ['node', 'auditoria.js'] },
  }, 'linux');
  assert.match(porCommand.error, /audit/);
});

test('GATE_ORDER começa em audit', () => {
  const { GATE_ORDER } = require('./engineering');
  assert.equal(GATE_ORDER[0], 'audit');
});

test('execução registra falha e não chama shell', () => {
  const chamadas = [];
  const runner = (cmd, args, options) => {
    chamadas.push({ cmd, args, options });
    return { status: cmd === 'falha' ? 2 : 0, stdout: 'ok', stderr: '' };
  };
  const resultado = executarPlano({
    id: 'app', cwd: 'C:\\work', gates: { test: ['node', '--test'], build: ['falha', 'build'] },
  }, runner, () => 10);
  assert.equal(resultado.ok, false);
  assert.equal(resultado.gates[1].exitCode, 2);
  assert.equal(chamadas[0].options.shell, false);
});

test('perfis backend e frontend exigem e2e e TypeScript exige typecheck', () => {
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'baseos-profile-'));
 fs.writeFileSync(path.join(tmp,'package.json'),JSON.stringify({scripts:{lint:'x',test:'x',build:'x'}}));
 fs.writeFileSync(path.join(tmp,'tsconfig.json'),'{}');
 for(const profile of ['backend','frontend'])assert.deepEqual(montarPlanoProjeto(tmp,{id:'a',root:'.',validation:{profile}}).missingGates,['typecheck','e2e']);
});
test('static check recusa HTML incompleto e aceita documento mínimo', () => {
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'baseos-static-'));
 const p=montarPlanoProjeto(tmp,{id:'site',type:'site',root:'.'});
 assert.equal(executarPlano(p).ok,false);
 fs.writeFileSync(path.join(tmp,'index.html'),'<!doctype html><html><head><title>Site</title></head><body>Site</body></html>');
 assert.equal(executarPlano(p).ok,true);
});
test('runner encerra execução pelo timeout real e não grava saída', () => {
 const r=executarPlano({id:'hang',cwd:process.cwd(),execution:{timeoutMs:100},gates:{test:[process.execPath,'-e','setInterval(()=>{},1000)']}});
 assert.equal(r.ok,false);assert.equal(r.gates[0].errorCode,'ETIMEDOUT');assert.equal(r.gates[0].stdoutTail,undefined);
});
test('evidência inclui fontes de projeto externo ao workspace', () => {
 const eng=require('./engineering');const root=fs.mkdtempSync(path.join(os.tmpdir(),'baseos-evidence-'));const external=fs.mkdtempSync(path.join(os.tmpdir(),'baseos-external-'));
 fs.writeFileSync(path.join(root,'baseos.config.json'),JSON.stringify({projects:[{id:'external',root:external}]}));fs.writeFileSync(path.join(external,'app.js'),'old');
 const e=eng.createEvidence(root,[],[]);fs.writeFileSync(path.join(external,'app.js'),'new');
 assert.equal(eng.checkEvidence(root,e).ok,false);
});

test('evidência registra versões das ferramentas usadas', () => {
 const eng=require('./engineering'),root=fs.mkdtempSync(path.join(os.tmpdir(),'baseos-tool-'));
 const e=eng.createEvidence(root,[],[]);
 assert.equal(typeof e.tools.npm,'string');assert.equal(typeof e.tools.git,'string');
});

test('evidência recusa zero projetos, resultado vermelho e gate obrigatório pulado', () => {
 const eng=require('./engineering'),root=fs.mkdtempSync(path.join(os.tmpdir(),'baseos-proof-'));
 for(const results of [[],[{ok:false,status:'failed',gates:[]}],[{ok:true,status:'passed',requiredGates:['test'],gates:[{name:'test',status:'skipped'}]}]])assert.equal(eng.checkEvidence(root,eng.createEvidence(root,[],results)).ok,false);
});
test('evidência inclui conteúdo através de junction de fonte', () => {
 const eng=require('./engineering'),root=fs.mkdtempSync(path.join(os.tmpdir(),'baseos-link-')),target=fs.mkdtempSync(path.join(os.tmpdir(),'baseos-link-target-'));
 fs.writeFileSync(path.join(target,'source.js'),'old');fs.symlinkSync(target,path.join(root,'linked'),process.platform==='win32'?'junction':'dir');
 const evidence=eng.createEvidence(root,[],[{ok:true,status:'passed',requiredGates:['test'],gates:[{name:'test',status:'passed',exitCode:0}]}]);
 fs.writeFileSync(path.join(target,'source.js'),'new');assert.equal(eng.checkEvidence(root,evidence).ok,false);
});

// T09 (V6.0): sensor de sintaxe sem dependência — node --check em todo JS do projeto.
test('syntax check aponta arquivo quebrado e ignora pastas geradas', () => {
 const { syntaxCheck } = require('./engineering');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'baseos-syntax-'));
 fs.mkdirSync(path.join(tmp,'src'));
 fs.writeFileSync(path.join(tmp,'src','ok.js'),'const a = 1;\nmodule.exports = a;\n');
 fs.writeFileSync(path.join(tmp,'src','ok.mjs'),'export const b = 2;\n');
 for(const ignorada of ['node_modules','dist','build','.git']){
  fs.mkdirSync(path.join(tmp,ignorada));fs.writeFileSync(path.join(tmp,ignorada,'x.js'),'const = ;');
 }
 assert.deepEqual(syntaxCheck(tmp),{checked:2,failures:[]});
 fs.writeFileSync(path.join(tmp,'src','quebrado.cjs'),'function (\n');
 const r=syntaxCheck(tmp);
 assert.equal(r.checked,3);
 assert.deepEqual(r.failures.map(f=>f.file),[path.join('src','quebrado.cjs')]);
 assert.match(r.failures[0].message,/SyntaxError/);
});
test('plano ganha gate syntax quando o projeto tem JavaScript e reprova sintaxe quebrada', () => {
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'baseos-syntax-plan-'));
 fs.writeFileSync(path.join(tmp,'index.html'),'<!doctype html><html><head><title>Site</title></head><body>Site</body></html>');
 assert.equal(montarPlanoProjeto(tmp,{id:'site',type:'site',root:'.'}).gates.syntax,undefined);
 fs.writeFileSync(path.join(tmp,'app.js'),'document.title = "ok";\n');
 const p=montarPlanoProjeto(tmp,{id:'site',type:'site',root:'.'});
 assert.ok(p.gates.syntax,'site com JS deve ganhar gate syntax');
 assert.equal(Object.keys(p.gates)[0],'syntax');
 assert.equal(executarPlano(p).ok,true);
 fs.writeFileSync(path.join(tmp,'app.js'),'document.title = ;\n');
 const r=executarPlano(p);
 assert.equal(r.ok,false);
 assert.equal(r.gates.find(g=>g.name==='syntax').status,'failed');
});
test('gate syntax só entra onde não há build nem é projeto de outra stack', () => {
 const base=()=>{const t=fs.mkdtempSync(path.join(os.tmpdir(),'baseos-syntax-scope-'));fs.writeFileSync(path.join(t,'app.js'),'const x = <b/>;\n');return t;};
 const comBuild=base();fs.writeFileSync(path.join(comBuild,'package.json'),JSON.stringify({scripts:{lint:'x',test:'x',build:'x'}}));
 assert.equal(montarPlanoProjeto(comBuild,{id:'a',root:'.'}).gates.syntax,undefined,'build responde pela sintaxe (JSX, TS)');
 const custom=base();
 assert.equal(montarPlanoProjeto(custom,{id:'py',root:'.',validation:{profile:'custom',requiredGates:['test']},commands:{test:['python','-m','pytest']}}).gates.syntax,undefined,'custom não ganha syntax');
 const semBuild=base();fs.writeFileSync(path.join(semBuild,'package.json'),JSON.stringify({scripts:{test:'x'}}));
 assert.ok(montarPlanoProjeto(semBuild,{id:'b',root:'.'}).gates.syntax,'node sem build ganha syntax');
 const { syntaxCheck } = require('./engineering');
 const gerado=fs.mkdtempSync(path.join(os.tmpdir(),'baseos-syntax-gen-'));
 for(const p of ['.next','out','coverage','.turbo','.cache','.nuxt','.output','.svelte-kit']){fs.mkdirSync(path.join(gerado,p));fs.writeFileSync(path.join(gerado,p,'x.js'),'const = ;');}
 assert.deepEqual(syntaxCheck(gerado),{checked:0,failures:[]});
});

// ---------- verificação pelo risco: escolha da trilha ----------

const { spawnSync } = require('node:child_process');
const eng = require('./engineering');
const RAPIDA = { lint: ['node', '-e', '0'], build: ['node', '-e', '0'] };
const FRENTE = { lint: ['node', '-e', '0'], 'test:relacionados': ['node', '-e', '0'] };
const projetoComRapida = (extra = {}) => ({ id: 'app', type: 'software', root: '.', verificacao: { rapida: RAPIDA, ...extra } });
const listaFixa = (...arquivos) => () => ({ ok: true, base: 'origin/main', arquivos: arquivos.map(arquivo => ({ arquivo, dentro: true })) });
const naoDeveListar = () => { throw new Error('não devia listar arquivos'); };

test('trilha: caminho de risco → completa, e diz qual arquivo decidiu', () => {
  for (const arquivo of [
    'db/migrations/0042_pedido.sql', 'prisma/schema.prisma', 'src/lib/auth/sessao.ts',
    'src/payments/cobranca.ts', 'src/app/api/pedidos/route.ts', 'src/integrations/protheus.ts',
    'src/lib/ai/prompt.ts', 'src/whatsapp/envio.ts', 'src/email/modelo.tsx', '.env.example',
    'package.json', 'pnpm-lock.yaml', 'wrangler.toml', 'vercel.json', 'workers/fila.ts',
  ]) {
    const d = eng.decidirTrilha(projetoComRapida(), { trilha: 'auto', cwd: '.', listar: listaFixa('src/components/Botao.tsx', arquivo) });
    assert.equal(d.trilha, 'completa', arquivo);
    assert.equal(d.arquivoDecisivo, arquivo);
    assert.match(d.motivo, new RegExp('arquivo de risco mudado: ' + arquivo.replace(/[.\\]/g, '\\$&')));
  }
});

test('trilha: só tela, texto e layout → rápida', () => {
  const d = eng.decidirTrilha(projetoComRapida(), {
    trilha: 'auto', cwd: '.',
    listar: listaFixa('src/components/Botao.tsx', 'src/styles/tema.css', 'src/app/page.tsx', 'README.md'),
  });
  assert.equal(d.trilha, 'rapida');
  assert.equal(d.arquivoDecisivo, undefined);
  assert.match(d.motivo, /4 arquivos mudados contra origin\/main.*nenhum em caminho de risco/);
});

test('trilha: sem config → completa, em qualquer opção', () => {
  const semConfig = { id: 'app', type: 'software', root: '.' };
  for (const trilha of [undefined, 'auto', 'rapida', 'frente', 'completa']) {
    const d = eng.decidirTrilha(semConfig, { trilha, cwd: '.', listar: naoDeveListar });
    assert.equal(d.trilha, 'completa', String(trilha));
  }
  assert.match(eng.decidirTrilha(semConfig, { trilha: 'auto', cwd: '.', listar: naoDeveListar }).motivo, /não declara verificacao\.rapida/);
  // bloco só com completa: ainda não há rápida a rodar
  const soCompleta = { ...semConfig, verificacao: { completa: { e2e: ['x'] } } };
  assert.equal(eng.decidirTrilha(soCompleta, { trilha: 'auto', cwd: '.', listar: naoDeveListar }).trilha, 'completa');
});

test('trilha: sem a opção vale a completa, sem olhar o Git', () => {
  const d = eng.decidirTrilha(projetoComRapida(), { cwd: '.', listar: naoDeveListar });
  assert.equal(d.trilha, 'completa');
  assert.match(d.motivo, /padrão/);
});

test('trilha: opção explícita vence o auto', () => {
  const soTela = listaFixa('src/styles/tema.css');
  const comRisco = listaFixa('db/migrations/001.sql');
  assert.equal(eng.decidirTrilha(projetoComRapida(), { trilha: 'completa', cwd: '.', listar: naoDeveListar }).trilha, 'completa');
  assert.equal(eng.decidirTrilha(projetoComRapida(), { trilha: 'rapida', cwd: '.', listar: soTela }).trilha, 'rapida');
  const forcada = eng.decidirTrilha(projetoComRapida(), { trilha: 'rapida', cwd: '.', listar: comRisco });
  assert.equal(forcada.trilha, 'rapida');
  assert.match(forcada.aviso, /arquivo de risco mudado: db\/migrations\/001\.sql/);
  assert.throws(() => eng.decidirTrilha(projetoComRapida(), { trilha: 'turbo' }), /trilha inválida/);
});

test('trilha frente: só por opção explícita; sem verificacao.frente usa a rápida, sem as duas a completa', () => {
  const comFrente = projetoComRapida({ frente: FRENTE });
  const soTela = listaFixa('src/styles/tema.css');
  const d = eng.decidirTrilha(comFrente, { trilha: 'frente', cwd: '.', listar: soTela });
  assert.equal(d.trilha, 'frente');
  assert.match(d.motivo, /pedida com --trilha frente/);
  // o auto nunca escolhe a frente
  assert.equal(eng.decidirTrilha(comFrente, { trilha: 'auto', cwd: '.', listar: soTela }).trilha, 'rapida');
  // sem verificacao.frente: usa a rápida
  const semFrente = eng.decidirTrilha(projetoComRapida(), { trilha: 'frente', cwd: '.', listar: soTela });
  assert.equal(semFrente.trilha, 'rapida');
  assert.match(semFrente.motivo, /sem verificacao\.frente, usa a rápida/);
  // só com frente declarada, ela roda; o auto cai na completa por falta de rápida
  const soFrente = { id: 'app', type: 'software', root: '.', verificacao: { frente: FRENTE } };
  assert.equal(eng.decidirTrilha(soFrente, { trilha: 'frente', cwd: '.', listar: soTela }).trilha, 'frente');
  assert.equal(eng.decidirTrilha(soFrente, { trilha: 'auto', cwd: '.', listar: naoDeveListar }).trilha, 'completa');
  // arquivo de risco avisa, mas a frente roda (a completa roda na junção)
  const comRisco = eng.decidirTrilha(comFrente, { trilha: 'frente', cwd: '.', listar: listaFixa('src/payments/x.ts') });
  assert.equal(comRisco.trilha, 'frente');
  assert.match(comRisco.aviso, /src\/payments\/x\.ts/);
});

test('trilha: na dúvida, completa (Git falhou, nada mudou ou arquivo sem classe conhecida)', () => {
  const falha = () => ({ ok: false, motivo: 'sem base para comparar' });
  const nada = () => ({ ok: true, base: 'origin/main', arquivos: [] });
  assert.match(eng.decidirTrilha(projetoComRapida(), { trilha: 'auto', cwd: '.', listar: falha }).motivo, /não deu para listar.*sem base/);
  assert.match(eng.decidirTrilha(projetoComRapida(), { trilha: 'auto', cwd: '.', listar: nada }).motivo, /nenhum arquivo mudado/);
  assert.equal(eng.decidirTrilha(projetoComRapida(), { trilha: 'auto', cwd: '.', listar: falha }).trilha, 'completa');
  assert.equal(eng.decidirTrilha(projetoComRapida(), { trilha: 'auto', cwd: '.', listar: nada }).trilha, 'completa');
  assert.equal(eng.arquivosMudados(null).ok, false);
  assert.equal(eng.arquivosMudados('.', { base: '--output=x' }).ok, false);
});

test('trilha: caminhosDeRisco do projeto somam aos padrão; fora da pasta só valem os padrão', () => {
  const p = projetoComRapida({ caminhosDeRisco: ['src/pedidos/**'] });
  assert.equal(eng.decidirTrilha(p, { trilha: 'auto', cwd: '.', listar: listaFixa('src/pedidos/lista.tsx') }).trilha, 'completa');
  assert.equal(eng.decidirTrilha(p, { trilha: 'auto', cwd: '.', listar: listaFixa('src/pagina.tsx') }).trilha, 'rapida');
  const fora = arquivo => () => ({ ok: true, base: 'main', arquivos: [{ arquivo, dentro: false }] });
  assert.equal(eng.decidirTrilha(p, { trilha: 'auto', cwd: '.', listar: fora('src/pedidos/x.tsx') }).trilha, 'rapida');
  assert.equal(eng.decidirTrilha(p, { trilha: 'auto', cwd: '.', listar: fora('supabase/migrations/1.sql') }).trilha, 'completa');
  assert.equal(eng.decidirTrilha(p, { trilha: 'auto', cwd: '.', listar: fora('saidas/analise.sql') }).trilha, 'rapida');
});

test('glob: *, **, ?, chaves, qualquer profundidade e maiúscula', () => {
  assert.equal(eng.casaGlob('**/migrations/**', 'a/b/migrations/1.sql'), true);
  assert.equal(eng.casaGlob('src/payments/**', 'outro/src/payments/a.ts'), false);
  assert.equal(eng.casaGlob('wrangler.toml', 'apps/x/wrangler.toml'), true);
  assert.equal(eng.casaGlob('/wrangler.toml', 'apps/x/wrangler.toml'), false);
  assert.equal(eng.casaGlob('**/auth.*', 'src/author.ts'), false);
  assert.equal(eng.casaGlob('src/{a,b}/*.ts', 'src/b/x.ts'), true);
  assert.equal(eng.casaGlob('src/?.ts', 'src/ab.ts'), false);
  assert.equal(eng.casaGlob('**/*.sql', 'db\\SEED.SQL'), true);
  assert.equal(eng.casaGlob('migrations/', 'x/migrations/1.sql'), true);
});

function plano(extra = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-trilha-'));
  fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ scripts: { lint: 'x', test: 'x', build: 'x' } }));
  const projeto = { id: 'app', type: 'software', root: '.', ...extra };
  return { projeto, plano: montarPlanoProjeto(tmp, projeto, 'linux') };
}

test('plano da trilha rápida e da frente roda só o declarado e herda os erros de estrutura', () => {
  const { projeto, plano: base } = plano({ verificacao: { rapida: RAPIDA, frente: FRENTE } });
  const rapido = eng.aplicarTrilha(base, projeto, { trilha: 'rapida', motivo: 'm' });
  assert.deepEqual(Object.keys(rapido.gates), ['lint', 'build']);
  assert.deepEqual(rapido.requiredGates, ['lint', 'build']);
  assert.equal(rapido.executable, true);
  assert.equal(rapido.error, undefined);
  assert.equal(rapido.trilha, 'rapida');
  const frente = eng.aplicarTrilha(base, projeto, { trilha: 'frente', motivo: 'm' });
  assert.deepEqual(Object.keys(frente.gates), ['lint', 'test:relacionados']);
  assert.equal(frente.trilha, 'frente');
  // a completa continua com os portões de hoje
  const completo = eng.aplicarTrilha(base, projeto, { trilha: 'completa', motivo: 'm' });
  assert.deepEqual(Object.keys(completo.gates), ['lint', 'test', 'build']);
  // erro de estrutura reprova também a rápida
  const quebrado = eng.aplicarTrilha({ ...base, errosBase: ['package.json inválido'] }, projeto, { trilha: 'rapida', motivo: 'm' });
  assert.equal(quebrado.executable, false);
  assert.match(quebrado.error, /package\.json inválido/);
  // root inexistente (sem errosBase) não vira executável por causa da rápida
  const semRoot = eng.aplicarTrilha({ id: 'x', gates: {}, error: 'root não encontrado' }, projeto, { trilha: 'rapida', motivo: 'm' });
  assert.equal(semRoot.error, 'root não encontrado');
});

test('verificacao.completa troca comandos sobre os portões de hoje; sem o bloco nada muda', () => {
  const { plano: padrao } = plano();
  assert.deepEqual(padrao.gates.test, ['npm', 'run', 'test']);
  const { plano: comBloco } = plano({ verificacao: { completa: { test: ['node', 'bateria.js'], e2e: ['node', 'e2e.js'] } } });
  assert.deepEqual(comBloco.gates.test, ['node', 'bateria.js']);
  assert.deepEqual(comBloco.gates.e2e, ['node', 'e2e.js']);
  assert.deepEqual(comBloco.gates.lint, ['npm', 'run', 'lint']);
});

test('evidência registra a trilha e rápida ou frente não valem como prova de release', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-eng-'));
  fs.writeFileSync(path.join(tmp, 'baseos.config.json'), '{}');
  const verde = trilha => ({
    ok: true, status: 'passed', trilha, requiredGates: ['lint'],
    gates: [{ name: 'lint', status: 'passed', exitCode: 0 }],
  });
  const completa = eng.createEvidence(tmp, [], [verde('completa')]);
  assert.equal(completa.trilha, 'completa');
  assert.equal(eng.checkEvidence(tmp, completa).ok, true);
  const rapida = eng.createEvidence(tmp, [], [verde('rapida')]);
  assert.equal(rapida.trilha, 'rapida');
  const conferencia = eng.checkEvidence(tmp, rapida);
  assert.equal(conferencia.ok, false);
  assert.match(conferencia.errors.join(' '), /trilha rápida não vale como prova de release/);
  const frente = eng.createEvidence(tmp, [], [verde('frente')]);
  assert.equal(frente.trilha, 'frente');
  assert.match(eng.checkEvidence(tmp, frente).errors.join(' '), /trilha frente não vale como prova de release/);
  assert.equal(eng.createEvidence(tmp, [], [verde('rapida'), verde('completa')]).trilha, 'mista');
  assert.equal(eng.createEvidence(tmp, [], []).trilha, 'completa');
});

test('arquivosMudados junta commits da branch, árvore de trabalho e arquivos novos', () => {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-git-'));
  const git = (...args) => {
    const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t.t', '-c', 'commit.gpgsign=false', ...args], { cwd: repo, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
  };
  const grava = (rel, texto = 'x') => { fs.mkdirSync(path.dirname(path.join(repo, rel)), { recursive: true }); fs.writeFileSync(path.join(repo, rel), texto); };
  git('init', '-q', '-b', 'main');
  grava('app/src/a.ts'); grava('app/src/b.ts'); grava('docs/leia.md');
  git('add', '.'); git('commit', '-q', '-m', 'base');
  git('checkout', '-q', '-b', 'feature');
  grava('app/db/migrations/001.sql'); git('add', '.'); git('commit', '-q', '-m', 'migração');
  grava('app/src/a.ts', 'mudou');
  fs.rmSync(path.join(repo, 'app/src/b.ts'));
  grava('app/src/novo.ts'); grava('docs/outro.md');
  const r = eng.arquivosMudados(path.join(repo, 'app'));
  assert.equal(r.ok, true, r.motivo);
  assert.equal(r.base, 'main');
  const dentro = r.arquivos.filter(a => a.dentro).map(a => a.arquivo);
  assert.deepEqual(dentro, ['db/migrations/001.sql', 'src/a.ts', 'src/b.ts', 'src/novo.ts']);
  assert.deepEqual(r.arquivos.filter(a => !a.dentro).map(a => a.arquivo), ['docs/outro.md']);
  assert.equal(eng.arquivosMudados(path.join(repo, 'app'), { base: 'nao-existe' }).ok, false);
  assert.equal(eng.arquivosMudados(fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-semgit-'))).ok, false);
});

test('comandos de verificacao com npm viram node + npm-cli.js no Windows e ficam como estão no resto', () => {
  assert.deepEqual(eng.comandoPortatil(['npm', 'run', 'lint'], 'linux'), ['npm', 'run', 'lint']);
  const win = eng.comandoPortatil(['npm', 'run', 'lint'], 'win32');
  assert.equal(win[0], process.execPath);
  assert.match(win[1], /npm-cli\.js$/);
  assert.deepEqual(win.slice(2), ['run', 'lint']);
  assert.deepEqual(eng.comandoPortatil(['node', 'x.js'], 'win32'), ['node', 'x.js']);
  const { projeto, plano: base } = plano({ verificacao: { frente: { lint: ['npm', 'run', 'lint'] } } });
  assert.deepEqual(eng.aplicarTrilha(base, projeto, { trilha: 'frente', motivo: 'm' }, 'linux').gates.lint, ['npm', 'run', 'lint']);
  assert.equal(eng.aplicarTrilha(base, projeto, { trilha: 'frente', motivo: 'm' }, 'win32').gates.lint[0], process.execPath);
});
