#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {lerConfig,capacidades,projetos}=require('./lib/baseos');
const {montarPlanoProjeto,executarPlano,createEvidence,checkEvidence,snapshotWorkspace}=require('./lib/engineering');
const root=path.resolve(process.cwd());
function main(){
 const flags=process.argv.slice(2);
 if(flags[0]==='--check-evidence'){
  if(flags.length!==2)throw Error('--check-evidence exige um arquivo');
  const result=checkEvidence(root,JSON.parse(fs.readFileSync(path.resolve(root,flags[1]),'utf8')));
  if(!result.ok)throw Error(result.errors.join('; '));console.log('Evidência íntegra e atual (checksum local, não assinatura).');return;
 }
 if(flags.some(f=>!['--doctor','--verify','--allow-empty'].includes(f)))throw Error('opção desconhecida');
 const verify=flags.includes('--verify');const config=lerConfig(root,{strict:true});const caps=capacidades(config);const projects=projetos(config);
 if(caps.erros.length||projects.erros.length)throw Error([...caps.erros,...projects.erros].join('; '));
 if(!caps.ativas.includes('engineering')||!projects.itens.length){
  if(verify&&!(flags.includes('--allow-empty')&&config.role==='template'))throw Error('engineering exige capability ativa e ao menos um projeto; --allow-empty é exclusivo do template');
  console.log('Nenhum projeto executado; isto não é evidência de release.');return;
 }
 const plans=projects.itens.map(p=>montarPlanoProjeto(root,p));
 console.log(`BaseOS engineering ${verify?'verify':'doctor'}`);
 plans.forEach(p=>console.log(`- ${p.id} · ${p.stack} · ${Object.keys(p.gates).join(', ')}${p.error?' · '+p.error:''}`));
 if(!verify)return;
 const inputs=snapshotWorkspace(root);
 const results=[];
 for(const p of plans){const r=executarPlano(p);results.push(r);r.gates.forEach(g=>console.log(`  ${g.status} ${g.name}`));}
 if(JSON.stringify(inputs)!==JSON.stringify(snapshotWorkspace(root)))results.push({project:'workspace',ok:false,status:'invalid',error:'fontes alteradas durante execução',gates:[]});
 const evidence=createEvidence(root,caps.ativas,results,inputs);const dir=path.join(root,'saidas','evidencias');fs.mkdirSync(dir,{recursive:true});
 const file=path.join(dir,`engineering-${evidence.generatedAt.replace(/[:.]/g,'-')}.json`);fs.writeFileSync(file,JSON.stringify(evidence,null,2)+'\n');console.log(`Evidência: ${path.relative(root,file)}`);
 if(results.some(r=>!r.ok))process.exitCode=1;
}
try{main();}catch(err){console.error('[ERRO] '+err.message);process.exitCode=1;}
