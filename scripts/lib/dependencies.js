'use strict';
// Offline preflight. Hash approval is a review record, not a malware guarantee.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const GROUPS = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];
const relative = (root, file) => path.relative(root, file).split(path.sep).join('/');
const inside = (root, file) => { const r = path.relative(root, file); return r === '' || (!r.startsWith('..' + path.sep) && r !== '..' && !path.isAbsolute(r)); };
function safe(root, file) {
  if (!inside(root, file)) throw new Error('Caminho fora do workspace.');
  if (fs.lstatSync(root).isSymbolicLink()) throw new Error('Raiz por link simbólico.');
  let current = root;
  for (const part of path.relative(root, file).split(path.sep).filter(Boolean)) {
    current = path.join(current, part);
    if (fs.existsSync(current) && fs.lstatSync(current).isSymbolicLink()) throw new Error('Link simbólico em superfície de dependências.');
  }
  return file;
}
function readPolicy(root) {
  const file = safe(root, path.join(root, 'baseos.policy.json'));
  if (!fs.existsSync(file)) return { version: 1, registries: ['https://registry.npmjs.org/'], lockfileApprovals: [], tools: [] };
  const p = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (p.version !== 1 || !Array.isArray(p.registries) || !p.registries.length || !Array.isArray(p.lockfileApprovals) || !Array.isArray(p.tools)) throw new Error('Política inválida.');
  for (const registry of p.registries) { const u = new URL(registry); if (u.protocol !== 'https:' || u.username || u.password || u.search || u.hash) throw new Error('Registry inválido.'); }
  for (const a of p.lockfileApprovals) if (!a || typeof a.path !== 'string' || !inside(root,path.resolve(root,a.path)) || !/^[a-f0-9]{64}$/.test(a.sha256) || typeof a.reviewedBy !== 'string' || !a.reviewedBy.trim() || typeof a.reason !== 'string' || !a.reason.trim() || (a.expiresAt !== undefined && (!Number.isFinite(Date.parse(a.expiresAt)) || Date.parse(a.expiresAt) <= Date.now()))) throw new Error('Aprovação inválida ou expirada.');
  for (const t of p.tools) if (!t || !t.name || !t.version || !t.origin || !t.reviewedBy || !t.reason || /^(latest|\*|next)$/.test(t.version)) throw new Error('Ferramenta sem revisão, versão ou origem.');
  return p;
}
function workspaceDirectories(root, base, manifest) {
  const patterns=Array.isArray(manifest.workspaces)?manifest.workspaces:manifest.workspaces?.packages;
  if(patterns===undefined)return [];
  if(!Array.isArray(patterns))throw new Error('Workspaces inválidos.');
  const found=[];
  for(const pattern of patterns) {
    if(typeof pattern!=='string'||pattern.startsWith('/')||pattern.includes('..')||pattern.includes('\\')||pattern.includes('**')||/[!{}[\]]/.test(pattern))throw new Error('Padrão workspace sem adaptador.');
    const visit=(dir,parts)=>{
      safe(root,dir);
      if(!parts.length){if(fs.existsSync(path.join(dir,'package.json')))found.push(dir);return;}
      const [head,...tail]=parts;
      if(head==='*'){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){if(entry.name==='node_modules'||entry.name==='.git')continue;if(entry.isDirectory()||entry.isSymbolicLink())visit(path.join(dir,entry.name),tail);}}
      else {if(head.includes('*'))throw new Error('Wildcard parcial sem adaptador.');const next=path.join(dir,head);if(fs.existsSync(next))visit(next,tail);}
    };
    visit(base,pattern.split('/').filter(Boolean));
  }
  return [...new Set(found)];
}
function workspaceMember(manifest, rel) {
  const patterns = Array.isArray(manifest.workspaces) ? manifest.workspaces : manifest.workspaces?.packages;
  return Array.isArray(patterns) && patterns.some(p => typeof p === 'string' && !p.includes('..') && new RegExp('^'+p.replace(/[.+?^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'[^/]+')+'$').test(rel));
}
// Deliberately conservative range adapter: unsupported npm syntax fails closed.
function satisfies(version, range) {
  if(version===range)return true;
  if(!/^\d+\.\d+\.\d+$/.test(version))return false;
  const v=version.split('.').map(Number);
  const compare=b=>v[0]-b[0]||v[1]-b[1]||v[2]-b[2];
  return range.split(/\s*\|\|\s*/).some(alternative=>alternative.trim().split(/\s+/).every(token=>{
    if(token==='*')return true;
    const m=/^(\^|~|>=|<=|>|<|=)?(\d+)\.(\d+)\.(\d+)$/.exec(token);
    if(!m)return false;
    const b=m.slice(2).map(Number),c=compare(b);
    switch(m[1]||'=') {case '=':return c===0;case '>=':return c>=0;case '<=':return c<=0;case '>':return c>0;case '<':return c<0;case '~':return c>=0&&v[0]===b[0]&&v[1]===b[1];case '^':return c>=0&&(b[0]>0?v[0]===b[0]:b[1]>0?v[0]===0&&v[1]===b[1]:c===0);default:return false;}
  }));
}
function analisarDependencias({ workspaceRoot, projectDir }) {
  const root = path.resolve(workspaceRoot); const project = path.resolve(projectDir);
  const result = { ok: false, hasDependencies: false, packageManager: null, lockfile: null, findings: [], inventory: [], files: [] };
  const fail = (id, message) => result.findings.push({ id, severity: 'ALERTA', message });
  const read = file => { safe(root,file); const raw=fs.readFileSync(file,'utf8'); result.files.push(relative(root,file)); return JSON.parse(raw); };
  try {
    safe(root,project); const policy=readPolicy(root);
    if (fs.existsSync(path.join(root,'baseos.policy.json'))) result.files.push('baseos.policy.json');
    const packageFile=path.join(project,'package.json');
    if (!fs.existsSync(packageFile)) { result.ok=true; return result; }
    const pkg=read(packageFile);
    for (const g of GROUPS) if(pkg[g] && (typeof pkg[g] !== 'object' || Array.isArray(pkg[g]))) throw new Error('Manifesto de dependências inválido.');
    result.hasDependencies=GROUPS.some(g=>Object.keys(pkg[g]||{}).length>0);
    const localWorkspaces=workspaceDirectories(root,project,pkg).map(dir=>({dir,pkg:read(path.join(dir,'package.json'))}));
    result.hasDependencies ||= localWorkspaces.some(w=>GROUPS.some(g=>Object.keys(w.pkg[g]||{}).length>0));
    result.packageManager='npm';
    let lockRoot=project;
    if (!fs.existsSync(path.join(project,'package-lock.json'))) {
      let parent=path.dirname(project);
      while(inside(root,parent) && parent!==project) {
        if(fs.existsSync(path.join(parent,'package.json'))) {const ancestor=read(path.join(parent,'package.json'));if(workspaceMember(ancestor,relative(parent,project)) && fs.existsSync(path.join(parent,'package-lock.json'))) {lockRoot=parent;break;} }
        if(parent===root)break; parent=path.dirname(parent);
      }
    }
    for (const dir of new Set([project,lockRoot])) {
      const manifest=dir===project?pkg:read(path.join(dir,'package.json'));
      if ((manifest.packageManager && !/^npm@\d+\.\d+\.\d+(?:[-+].*)?$/.test(manifest.packageManager)) || ['yarn.lock','pnpm-lock.yaml','bun.lock','bun.lockb','npm-shrinkwrap.json'].some(f=>fs.existsSync(path.join(dir,f)))) fail('DEP_UNSUPPORTED_MANAGER','Gerenciador sem adaptador de verificação; somente npm é suportado.');
    }
    const lockPath=path.join(lockRoot,'package-lock.json');
    if (!fs.existsSync(lockPath)) {if(result.hasDependencies)fail('DEP_LOCK_MISSING','Dependências exigem package-lock.json.');result.ok=!result.findings.length;return result;}
    const lock=read(lockPath);result.lockfile=relative(root,lockPath);
    if (![2,3].includes(lock.lockfileVersion) || !lock.packages || typeof lock.packages!=='object' || Array.isArray(lock.packages)) throw new Error('Lockfile npm v2/v3 com packages é obrigatório.');
    const lockManifest=lockRoot===project?pkg:read(path.join(lockRoot,'package.json'));
    for(const dir of workspaceDirectories(root,lockRoot,lockManifest)) {
      const member=read(path.join(dir,'package.json'));const locked=lock.packages[relative(lockRoot,dir)];
      if(!locked) {fail('DEP_WORKSPACE_MISSING','Workspace ausente no lockfile.');continue;}
      for(const g of GROUPS)if(JSON.stringify(Object.entries(member[g]||{}).sort())!==JSON.stringify(Object.entries(locked[g]||{}).sort()))fail('DEP_MANIFEST_MISMATCH','Manifesto workspace e lockfile divergem.');
    }
    const key=relative(lockRoot,project);const entry=lock.packages[key];
    if(!entry)throw new Error('Projeto ausente no lockfile.');
    for(const g of GROUPS) if(JSON.stringify(Object.entries(pkg[g]||{}).sort())!==JSON.stringify(Object.entries(entry[g]||{}).sort()))fail('DEP_MANIFEST_MISMATCH','Manifesto e lockfile divergem.');
    for(const [location,item] of Object.entries(lock.packages)) {
      safe(root,path.resolve(lockRoot,location));
      if(!item || typeof item!=='object')throw new Error('Entrada inválida no lockfile.');
      if(item.link) {
        if(typeof item.resolved!=='string')throw new Error('Workspace link inválido.');
        const dest=path.resolve(lockRoot,item.resolved);safe(root,dest);
        const ancestor=read(path.join(lockRoot,'package.json'));
        if(!workspaceMember(ancestor,relative(lockRoot,dest)) || !lock.packages[relative(lockRoot,dest)] || !fs.existsSync(path.join(dest,'package.json')))fail('DEP_LINK_INVALID','Link exige workspace interno declarado e manifesto existente.');
        continue;
      }
      if(!location.includes('node_modules/'))continue;
      result.inventory.push({path:location,version:item.version,dev:!!item.dev,optional:!!item.optional});
      if(!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(item.version||''))fail('DEP_VERSION_INVALID','Versão resolvida deve ser exata.');
      let allowed=false;
      try {const u=new URL(item.resolved);allowed=u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&policy.registries.some(r=>{const a=new URL(r);return u.origin===a.origin && u.pathname.startsWith(a.pathname.endsWith('/')?a.pathname:a.pathname+'/');});}catch{}
      if(!allowed)fail('DEP_ORIGIN_UNAPPROVED','Pacote com origem não aprovada.');
      const integrity=/^sha(512|384|256)-([A-Za-z0-9+/]+={0,2})$/.exec(item.integrity||'');
      if(!integrity || Buffer.from(integrity[2],'base64').length!==Number(integrity[1])/8 || Buffer.from(integrity[2],'base64').toString('base64')!==integrity[2])fail('DEP_INTEGRITY_MISSING','Pacote exige integridade criptográfica.');
    }
    // All declared edges must resolve using Node's ancestor lookup, including dev/optional.
    for(const [location,item] of Object.entries(lock.packages))for(const group of GROUPS)for(const [name,range]of Object.entries(item[group]||{})) {
      if(typeof range!=='string' || /^(?:git|https?:|file:|link:|github:|npm:)/i.test(range)) { fail('DEP_SPEC_UNSUPPORTED','Origem direta não suportada; use registry aprovado.');continue; }
      let dir=location;let found;
      while(true){found=lock.packages[(dir?dir+'/':'')+'node_modules/'+name];if(found||!dir)break;dir=path.posix.dirname(dir);if(dir==='.')dir='';}
      if(!found && !(group==='peerDependencies'&&item.peerDependenciesMeta?.[name]?.optional))fail('DEP_EDGE_MISSING','Dependência declarada ausente no lockfile.');
      if(found && !found.link && !satisfies(found.version,range))fail('DEP_VERSION_MISMATCH','Versão exata declarada diverge do pacote resolvido.');
    }
    result.hasDependencies ||= result.inventory.length>0;
    if(result.hasDependencies){const sha=crypto.createHash('sha256').update(fs.readFileSync(lockPath)).digest('hex');if(!policy.lockfileApprovals.some(a=>a.path===result.lockfile&&a.sha256===sha&&(!a.expiresAt||Date.parse(a.expiresAt)>Date.now())))fail('DEP_REVIEW_REQUIRED','Hash do lockfile requer revisão vigente em baseos.policy.json.');}
  } catch { fail('DEP_INVALID_INPUT','Não foi possível validar política, manifesto, caminhos ou lockfile.'); }
  result.files=[...new Set(result.files)];result.ok=result.findings.length===0;return result;
}
module.exports={analisarDependencias,readPolicy};
