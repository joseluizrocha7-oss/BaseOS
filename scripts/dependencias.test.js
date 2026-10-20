'use strict';
const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const os=require('node:os');const path=require('node:path');
function api(){try{return require('./dependencias');}catch{assert.fail('CLI deve existir');}}
test('CLI retorna erro antes de instalar projeto sem lock',()=>{const root=fs.mkdtempSync(path.join(os.tmpdir(),'dep-cli-'));fs.writeFileSync(path.join(root,'package.json'),JSON.stringify({dependencies:{a:'1.0.0'}}));let ran=false;const code=api().main(['check','--root',root,'--project','.','--install'],{log:()=>{},run:()=>{ran=true;}});assert.equal(code,1);assert.equal(ran,false);});
test('CLI sem dependências verifica com sucesso',()=>{const root=fs.mkdtempSync(path.join(os.tmpdir(),'dep-cli-'));fs.writeFileSync(path.join(root,'package.json'),'{}');assert.equal(api().main(['check','--root',root,'--project','.'],{log:()=>{}}),0);});
test('CLI rejeita flag desconhecida',()=>{assert.equal(api().main(['check','--project','.','--instal'],{log:()=>{}}),1);});
