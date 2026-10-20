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
