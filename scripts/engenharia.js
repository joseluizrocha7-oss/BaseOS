#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { lerConfig, capacidades, projetos } = require('./lib/baseos');
const { montarPlanoProjeto, executarPlano } = require('./lib/engineering');

const rootDir = path.resolve(process.cwd());
const flags = process.argv.slice(2);
const modo = flags.includes('--verify') ? 'verify' : 'doctor';
const desconhecidas = flags.filter(f => !['--doctor', '--verify'].includes(f));

function fail(message) {
  console.error('[ERRO] ' + message);
  process.exitCode = 1;
}

if (desconhecidas.length) {
  fail(`opção desconhecida: ${desconhecidas.join(', ')}`);
} else {
  const config = lerConfig(rootDir);
  const caps = capacidades(config);
  const manifestProjects = projetos(config);

  if (caps.erros.length || manifestProjects.erros.length) {
    [...caps.erros, ...manifestProjects.erros].forEach(fail);
  } else if (!caps.ativas.includes('engineering')) {
    console.log('Capability engineering não está ativa neste workspace.');
  } else if (manifestProjects.itens.length === 0) {
    console.log('Nenhum projeto de engenharia declarado em baseos.config.json.');
  } else {
    const planos = manifestProjects.itens
      .filter(p => p.type === 'software' || p.type === 'automation')
      .map(p => montarPlanoProjeto(rootDir, p));

    console.log(`BaseOS engineering ${modo === 'verify' ? 'verify' : 'doctor'}`);
    for (const plano of planos) {
      const gates = Object.keys(plano.gates);
      console.log(`- ${plano.id} · ${plano.stack} · ${gates.length ? gates.join(', ') : 'sem gates'}`);
      if (plano.error) console.log(`  ${plano.error}`);
      if (plano.stack === 'remote') console.log('  repositório remoto: execução local indisponível');
    }

    if (modo === 'verify') {
      const executable = planos.filter(p => p.executable);
      const results = executable.map(plano => {
        console.log(`\n[${plano.id}] executando ${Object.keys(plano.gates).join(', ')}`);
        const result = executarPlano(plano);
        result.gates.forEach(g => console.log(`  ${g.exitCode === 0 ? 'OK' : 'FALHA'} ${g.name} (${g.durationMs} ms)`));
        return result;
      });

      const evidence = {
        schemaVersion: 1,
        generatedAt: new Date().toISOString(),
        workspace: rootDir,
        capabilities: caps.ativas,
        results,
      };
      const evidenceDir = path.join(rootDir, 'saidas', 'evidencias');
      fs.mkdirSync(evidenceDir, { recursive: true });
      const stamp = evidence.generatedAt.replace(/[:.]/g, '-');
      const evidencePath = path.join(evidenceDir, `engineering-${stamp}.json`);
      fs.writeFileSync(evidencePath, JSON.stringify(evidence, null, 2) + '\n', 'utf8');
      console.log(`\nEvidência: ${path.relative(rootDir, evidencePath)}`);

      if (executable.length !== planos.length || results.length === 0 || results.some(r => !r.ok)) {
        process.exitCode = 1;
      }
    }
  }
}

