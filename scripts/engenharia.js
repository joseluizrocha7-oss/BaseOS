#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {lerConfig,capacidades,projetos}=require('./lib/baseos');
const {montarPlanoProjeto,executarPlano,createEvidence,checkEvidence,snapshotWorkspace,TRILHAS,rotuloTrilha,decidirTrilha,aplicarTrilha}=require('./lib/engineering');
const root=path.resolve(process.cwd());
// --trilha rapida|frente|completa|auto escolhe a verificação pelo risco; --base <ref> é a base do auto.
// Sem --trilha o comportamento é o de sempre (completa).
function lerFlags(args){
 const opcoes={verify:false,allowEmpty:false};
 for(let i=0;i<args.length;i++){
  const f=args[i];
  if(f==='--doctor')continue;
  if(f==='--verify')opcoes.verify=true;
  else if(f==='--allow-empty')opcoes.allowEmpty=true;
  else if(f==='--trilha'||f==='--base'){
   const valor=args[++i];
   if(valor===undefined||valor.startsWith('--'))throw Error(`${f} exige um valor`);
   opcoes[f.slice(2)]=valor;
  }
  else if(f.startsWith('--trilha=')||f.startsWith('--base='))opcoes[f.slice(2,f.indexOf('='))]=f.slice(f.indexOf('=')+1);
  else throw Error('opção desconhecida');
 }
 if(opcoes.trilha!==undefined&&!TRILHAS.includes(opcoes.trilha))throw Error(`trilha inválida: ${opcoes.trilha} (use rapida, frente, completa ou auto)`);
 return opcoes;
}
function main(){
 const flags=process.argv.slice(2);
 if(flags[0]==='--check-evidence'){
  if(flags.length!==2)throw Error('--check-evidence exige um arquivo');
  const result=checkEvidence(root,JSON.parse(fs.readFileSync(path.resolve(root,flags[1]),'utf8')));
  if(!result.ok)throw Error(result.errors.join('; '));console.log('Evidência íntegra e atual (checksum local, não assinatura).');return;
 }
 const opts=lerFlags(flags);
 const verify=opts.verify;const config=lerConfig(root,{strict:true});const caps=capacidades(config);const projects=projetos(config);
 if(caps.erros.length||projects.erros.length)throw Error([...caps.erros,...projects.erros].join('; '));
 if(!caps.ativas.includes('engineering')||!projects.itens.length){
  if(verify&&!(opts.allowEmpty&&config.role==='template'))throw Error('engineering exige capability ativa e ao menos um projeto; --allow-empty é exclusivo do template');
  console.log('Nenhum projeto executado; isto não é evidência de release.');return;
 }
 const plans=projects.itens.map(p=>{
  const plano=montarPlanoProjeto(root,p);
  return aplicarTrilha(plano,p,decidirTrilha(p,{trilha:opts.trilha,cwd:plano.cwd,base:opts.base}));
 });
 console.log(`BaseOS engineering ${verify?'verify':'doctor'}`);
 plans.forEach((p,i)=>{
  console.log(`- ${p.id} · ${p.stack} · ${Object.keys(p.gates).join(', ')}${p.error?' · '+p.error:''}`);
  if(opts.trilha!==undefined)console.log(`  trilha: ${rotuloTrilha(p.trilha)} · ${p.decisaoTrilha.motivo}`);
  else if(!verify)for(const t of['rapida','frente']){const g=projects.itens[i].verificacao?.[t];if(g)console.log(`  trilha ${rotuloTrilha(t)} declarada: ${Object.keys(g).join(', ')}`);}
  if(p.decisaoTrilha.aviso)console.log(`  AVISO: ${p.decisaoTrilha.aviso}`);
 });
 if(!verify)return;
 const inputs=snapshotWorkspace(root);
 const results=[];
 for(const p of plans){const r=executarPlano(p);results.push(r);r.gates.forEach(g=>console.log(`  ${g.status} ${g.name}`));}
 if(JSON.stringify(inputs)!==JSON.stringify(snapshotWorkspace(root)))results.push({project:'workspace',ok:false,status:'invalid',error:'fontes alteradas durante execução',gates:[]});
 const evidence=createEvidence(root,caps.ativas,results,inputs);const dir=path.join(root,'saidas','evidencias');fs.mkdirSync(dir,{recursive:true});
 const file=path.join(dir,`engineering-${evidence.generatedAt.replace(/[:.]/g,'-')}.json`);fs.writeFileSync(file,JSON.stringify(evidence,null,2)+'\n');console.log(`Evidência: ${path.relative(root,file)}`);
 if(evidence.trilha==='frente')console.log('Trilha frente: esta evidência cobre só a área da frente e não vale para release. A bateria inteira roda uma vez por rodada, na junção, por quem orquestra: npm run engenharia:verify -- --trilha completa');
 else if(evidence.trilha!=='completa')console.log(`Trilha ${rotuloTrilha(evidence.trilha)}: esta evidência não vale para release. Depois de publicar, rode a bateria inteira: npm run engenharia:verify -- --trilha completa`);
 if(results.some(r=>!r.ok))process.exitCode=1;
}
try{main();}catch(err){console.error('[ERRO] '+err.message);process.exitCode=1;}
