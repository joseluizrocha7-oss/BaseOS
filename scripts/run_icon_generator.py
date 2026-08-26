# -*- coding: utf-8 -*-
import io, sys, os, subprocess

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

mjs_code = """import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const amilShieldSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <!-- Gradiente Azul Amil Saúde -->
    <linearGradient id="amilBlueGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="40%" stop-color="#0077c8" />
      <stop offset="100%" stop-color="#004f9f" />
    </linearGradient>
    <linearGradient id="amilLeafGrad" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#004f9f" />
      <stop offset="50%" stop-color="#0077c8" />
      <stop offset="100%" stop-color="#e0f2fe" />
    </linearGradient>
    <linearGradient id="shieldFill" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0f172a" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="6" stdDeviation="10" flood-color="#0077c8" flood-opacity="0.4" />
    </filter>
  </defs>
  <path d="M 256 32 C 340 32 432 64 432 64 C 432 256 340 400 256 464 C 172 400 80 256 80 64 C 80 64 172 32 256 32 Z" fill="url(#shieldFill)" stroke="url(#amilBlueGrad)" stroke-width="20" stroke-linejoin="round" filter="url(#glow)" />
  <path d="M 256 68 C 324 68 396 94 396 94 C 396 244 324 362 256 418 C 188 362 116 244 116 94 C 116 94 188 68 256 68 Z" fill="none" stroke="rgba(56, 189, 248, 0.45)" stroke-width="6" stroke-linejoin="round" />
  <path d="M 256 360 C 256 360 350 290 350 180 C 350 120 310 90 310 90 C 310 90 330 160 270 220 C 230 260 256 360 256 360 Z" fill="url(#amilLeafGrad)" />
  <path d="M 256 360 C 256 360 190 280 190 200 C 190 150 226 120 226 120 C 226 120 206 170 240 230 C 254 256 256 360 256 360 Z" fill="#ffffff" />
  <path d="M 256 360 Q 252 230 300 130" fill="none" stroke="#0077c8" stroke-width="10" stroke-linecap="round" />
</svg>`;

async function run() {
  const svgBuf = Buffer.from(amilShieldSvg);

  const svgs = [
    'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/img/favicon.svg',
    'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/abc/img/favicon.svg',
    'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/campinas/img/favicon.svg',
    'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/indaiatuba/img/favicon.svg',
    'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/jundiai/img/favicon.svg',
    'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/sorocaba/img/favicon.svg',
    'c:/Users/josel/Documents/A virada/CRM ABR/public/marca-abr.svg'
  ];
  for (const s of svgs) {
    fs.mkdirSync(path.dirname(s), { recursive: true });
    fs.writeFileSync(s, amilShieldSvg, 'utf-8');
    console.log('SVG ok: ' + s);
  }

  const pngs = [
    { p: 'c:/Users/josel/Documents/A virada/CRM ABR/src/app/icon.png', s: 32 },
    { p: 'c:/Users/josel/Documents/A virada/CRM ABR/src/app/apple-icon.png', s: 180 },
    { p: 'c:/Users/josel/Documents/A virada/CRM ABR/public/icon.png', s: 64 },
    { p: 'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/img/favicon.png', s: 64 },
    { p: 'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/favicon.png', s: 64 },
    { p: 'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/abc/img/favicon.png', s: 64 },
    { p: 'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/campinas/img/favicon.png', s: 64 },
    { p: 'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/indaiatuba/img/favicon.png', s: 64 },
    { p: 'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/jundiai/img/favicon.png', s: 64 },
    { p: 'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/sorocaba/img/favicon.png', s: 64 }
  ];
  for (const item of pngs) {
    fs.mkdirSync(path.dirname(item.p), { recursive: true });
    await sharp(svgBuf).resize(item.s, item.s).png().toFile(item.p);
    console.log('PNG ok (' + item.s + 'x' + item.s + '): ' + item.p);
  }

  const painel = 'c:/Users/josel/Documents/A virada/CRM ABR/src/app/(app)/painel/page.tsx';
  if (fs.existsSync(painel)) {
    let txt = fs.readFileSync(painel, 'utf-8');
    txt = txt.replaceAll('bg-[#fec810]', 'bg-[#0077c8]');
    fs.writeFileSync(painel, txt, 'utf-8');
    console.log('Painel ok!');
  }
}
run().catch(console.error);
"""

script_dir = r"C:\Users\josel\Documents\A virada\CRM ABR\scripts"
os.makedirs(script_dir, exist_ok=True)
script_path = os.path.join(script_dir, "generate_icons.mjs")

with open(script_path, "w", encoding="utf-8") as f:
    f.write(mjs_code)

print("generate_icons.mjs gravado com sucesso!")
res = subprocess.run(["node", "scripts/generate_icons.mjs"], cwd=r"C:\Users\josel\Documents\A virada\CRM ABR", capture_output=True, text=True)
print("Stdout:", res.stdout)
print("Stderr:", res.stderr)
