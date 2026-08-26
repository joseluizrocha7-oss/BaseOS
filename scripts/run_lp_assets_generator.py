# -*- coding: utf-8 -*-
import io, sys, os, subprocess

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

mjs_code = """import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

// 1. Escudo Amil SVG (Quadrado)
const amilShieldSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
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

// 2. Logo Horizontal ABR SVG (Dark)
const logoAbrSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 96" width="460" height="96">
  <defs>
    <linearGradient id="amilBlueGradL" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="40%" stop-color="#0077c8" />
      <stop offset="100%" stop-color="#004f9f" />
    </linearGradient>
    <linearGradient id="amilLeafL" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#004f9f" />
      <stop offset="50%" stop-color="#0077c8" />
      <stop offset="100%" stop-color="#e0f2fe" />
    </linearGradient>
    <linearGradient id="shieldFillL" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0f172a" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
  </defs>
  <g transform="translate(12, 6) scale(0.165)">
    <path d="M 256 32 C 340 32 432 64 432 64 C 432 256 340 400 256 464 C 172 400 80 256 80 64 C 80 64 172 32 256 32 Z" fill="url(#shieldFillL)" stroke="url(#amilBlueGradL)" stroke-width="22" stroke-linejoin="round" />
    <path d="M 256 68 C 324 68 396 94 396 94 C 396 244 324 362 256 418 C 188 362 116 244 116 94 C 116 94 188 68 256 68 Z" fill="none" stroke="rgba(56, 189, 248, 0.45)" stroke-width="8" stroke-linejoin="round" />
    <path d="M 256 360 C 256 360 350 290 350 180 C 350 120 310 90 310 90 C 310 90 330 160 270 220 C 230 260 256 360 256 360 Z" fill="url(#amilLeafL)" />
    <path d="M 256 360 C 256 360 190 280 190 200 C 190 150 226 120 226 120 C 226 120 206 170 240 230 C 254 256 256 360 256 360 Z" fill="#ffffff" />
    <path d="M 256 360 Q 252 230 300 130" fill="none" stroke="#0077c8" stroke-width="12" stroke-linecap="round" />
  </g>
  <text x="108" y="55" font-family="'Sora', 'Inter', sans-serif" font-weight="900" font-size="48" letter-spacing="-0.04em">
    <tspan fill="#ffffff">A</tspan><tspan fill="#0077c8">B</tspan><tspan fill="#ffffff">R</tspan>
  </text>
  <text x="110" y="78" font-family="'Sora', 'Inter', sans-serif" font-weight="700" font-size="12.5" fill="#0077c8" letter-spacing="0.16em" text-transform="uppercase">
    CORRETORA DE SEGUROS
  </text>
</svg>`;

// 3. Open Graph Image SVG (1200x630)
const ogImageSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0a192f" />
      <stop offset="50%" stop-color="#0f2b48" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
    <linearGradient id="blueAccent" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="100%" stop-color="#0077c8" />
    </linearGradient>
    <filter id="ogGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="10" stdDeviation="20" flood-color="#0077c8" flood-opacity="0.5" />
    </filter>
  </defs>

  <!-- Background -->
  <rect width="1200" height="630" fill="url(#bgGrad)" />
  <circle cx="1050" cy="150" r="300" fill="#0077c8" opacity="0.15" filter="blur(60px)" />
  <circle cx="150" cy="500" r="250" fill="#0284c7" opacity="0.12" filter="blur(50px)" />

  <!-- Badge Top -->
  <g transform="translate(80, 80)">
    <rect width="320" height="42" rx="21" fill="rgba(56, 189, 248, 0.15)" stroke="rgba(56, 189, 248, 0.4)" stroke-width="1.5" />
    <text x="30" y="27" font-family="'Sora', sans-serif" font-weight="700" font-size="14" fill="#38bdf8" letter-spacing="0.1em">
      ✓ CORRETORA HABILITADA SUSEP
    </text>
  </g>

  <!-- Headline -->
  <text x="80" y="210" font-family="'Sora', sans-serif" font-weight="800" font-size="54" fill="#ffffff" letter-spacing="-0.03em">
    Plano de Saúde Amil
  </text>
  <text x="80" y="275" font-family="'Sora', sans-serif" font-weight="800" font-size="44" fill="url(#blueAccent)" letter-spacing="-0.02em">
    Tabela Oficial para Empresas e MEI
  </text>

  <!-- Bullets -->
  <g transform="translate(80, 340)">
    <text x="0" y="0" font-family="'Inter', sans-serif" font-weight="600" font-size="22" fill="#e2e8f0">
      <tspan fill="#38bdf8">●</tspan>  A partir de 2 vidas com até 35% de economia
    </text>
    <text x="0" y="45" font-family="'Inter', sans-serif" font-weight="600" font-size="22" fill="#e2e8f0">
      <tspan fill="#38bdf8">●</tspan>  Atendimento completo em todo o Estado de São Paulo
    </text>
    <text x="0" y="90" font-family="'Inter', sans-serif" font-weight="600" font-size="22" fill="#e2e8f0">
      <tspan fill="#38bdf8">●</tspan>  Cotação expressa e consultoria especializada ABR
    </text>
  </g>

  <!-- Footer ABR -->
  <g transform="translate(80, 520)">
    <text x="0" y="25" font-family="'Sora', sans-serif" font-weight="800" font-size="24" fill="#ffffff">
      ABR <tspan fill="#0077c8">CORRETORA</tspan>
    </text>
    <text x="0" y="48" font-family="'Inter', sans-serif" font-weight="600" font-size="14" fill="#94a3b8" letter-spacing="0.1em">
      SEGUROS E SAÚDE · SUSEP Nº 232146144
    </text>
  </g>

  <!-- Right Big Shield -->
  <g transform="translate(850, 180) scale(0.65)" filter="url(#ogGlow)">
    <path d="M 256 32 C 340 32 432 64 432 64 C 432 256 340 400 256 464 C 172 400 80 256 80 64 C 80 64 172 32 256 32 Z" fill="#0f172a" stroke="url(#blueAccent)" stroke-width="24" stroke-linejoin="round" />
    <path d="M 256 68 C 324 68 396 94 396 94 C 396 244 324 362 256 418 C 188 362 116 244 116 94 C 116 94 188 68 256 68 Z" fill="none" stroke="rgba(56, 189, 248, 0.4)" stroke-width="8" stroke-linejoin="round" />
    <path d="M 256 360 C 256 360 350 290 350 180 C 350 120 310 90 310 90 C 310 90 330 160 270 220 C 230 260 256 360 256 360 Z" fill="url(#blueAccent)" />
    <path d="M 256 360 C 256 360 190 280 190 200 C 190 150 226 120 226 120 C 226 120 206 170 240 230 C 254 256 256 360 256 360 Z" fill="#ffffff" />
    <path d="M 256 360 Q 252 230 300 130" fill="none" stroke="#0077c8" stroke-width="12" stroke-linecap="round" />
  </g>
</svg>`;

async function main() {
  const shieldBuf = Buffer.from(amilShieldSvg);
  const logoBuf = Buffer.from(logoAbrSvg);
  const ogBuf = Buffer.from(ogImageSvg);

  const lpDirs = [
    'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp',
    'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/abc',
    'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/campinas',
    'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/indaiatuba',
    'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/jundiai',
    'c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/sorocaba'
  ];

  for (const dir of lpDirs) {
    const imgDir = path.join(dir, 'img');
    fs.mkdirSync(imgDir, { recursive: true });

    // SVGs
    fs.writeFileSync(path.join(imgDir, 'favicon.svg'), amilShieldSvg, 'utf-8');
    fs.writeFileSync(path.join(imgDir, 'logo-abr.svg'), logoAbrSvg, 'utf-8');

    // PNGs
    await sharp(shieldBuf).resize(64, 64).png().toFile(path.join(imgDir, 'favicon.png'));
    await sharp(logoBuf).resize(460, 96).png().toFile(path.join(imgDir, 'logo-abr.png'));
    await sharp(ogBuf).resize(1200, 630).png().toFile(path.join(imgDir, 'og-image.png'));
    console.log('✓ Atualizado diretório: ' + imgDir);
  }

  // Raiz favicon.png
  await sharp(shieldBuf).resize(64, 64).png().toFile('c:/Users/josel/Documents/A virada/Santa Saude/sites/lp-amil-sp/favicon.png');
  console.log('✓ Raiz favicon.png atualizado');
}

main().catch(console.error);
"""

script_path = r"C:\Users\josel\Documents\A virada\CRM ABR\scripts\generate_all_lp_assets.mjs"
with open(script_path, "w", encoding="utf-8") as f:
    f.write(mjs_code)

res = subprocess.run(["node", "scripts/generate_all_lp_assets.mjs"], cwd=r"C:\Users\josel\Documents\A virada\CRM ABR", capture_output=True, text=True)
print("Stdout:", res.stdout)
print("Stderr:", res.stderr)
