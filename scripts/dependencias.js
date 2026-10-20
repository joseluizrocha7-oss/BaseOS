#!/usr/bin/env node
'use strict';
const path=require('node:path');const {spawnSync}=require('node:child_process');const {analisarDependencias}=require('./lib/dependencies');
function main(args=process.argv.slice(2),{log=console.log,run=spawnSync}={}) {
 const val=flag=>{const i=args.indexOf(flag);return i<0?undefined:args[i+1];};
 const allowed=new Set(['--project','--root','--install']);
 let invalid=args[0]!=='check';
 for(let i=1;i<args.length&&!invalid;i++){
   const flag=args[i];
   if(!allowed.has(flag)){invalid=true;break;}
   if(flag!=='--install'){if(i+1>=args.length||args[i+1].startsWith('--')){invalid=true;break;}i++;}
 }
 if(invalid||!val('--project')){log('Uso: dependencias check --project caminho [--root workspace] [--install]');return 1;}
 const root=path.resolve(val('--root')||process.cwd());const project=path.resolve(root,val('--project'));
 const result=analisarDependencias({workspaceRoot:root,projectDir:project});log(JSON.stringify(result,null,2));if(!result.ok)return 1;
 if(args.includes('--install')&&result.hasDependencies) {
   const env={};for(const key of ['PATH','Path','SystemRoot','SYSTEMROOT','COMSPEC','ComSpec','TEMP','TMP','HOME','USERPROFILE'])if(process.env[key])env[key]=process.env[key];
   env.npm_config_ignore_scripts='true';env.npm_config_audit='false';env.npm_config_fund='false';
   const npm=process.platform==='win32'?'npm.cmd':'npm';
   // Windows cmd launcher only receives fixed tokens; no project content is interpolated.
   const output=process.platform==='win32'?run(env.ComSpec||env.COMSPEC||'cmd.exe',['/d','/s','/c','npm.cmd ci --ignore-scripts --no-audit --no-fund'],{cwd:path.dirname(path.resolve(root,result.lockfile)),env,timeout:120000,maxBuffer:1024*1024,windowsHide:true}):run(npm,['ci','--ignore-scripts','--no-audit','--no-fund'],{cwd:path.dirname(path.resolve(root,result.lockfile)),env,timeout:120000,maxBuffer:1024*1024,windowsHide:true});
   if(output.error||output.status!==0){log('Instalação falhou ou excedeu o limite; saída omitida para proteger credenciais.');return 1;}
 }
 return 0;
}
if(require.main===module)process.exitCode=main();module.exports={main};
