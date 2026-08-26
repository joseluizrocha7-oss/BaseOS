import { writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = dirname(fileURLToPath(import.meta.url));

const urls = [
  { url: 'https://melhoresplanosmedicos.com.br/wp-content/uploads/2026/03/Hospital-Ana-costa.webp', name: 'hospital-ana-costa.webp' },
  { url: 'https://melhoresplanosmedicos.com.br/wp-content/uploads/2026/03/Hospital-Madre-Theodora.webp', name: 'hospital-madre-theodora.webp' },
  { url: 'https://melhoresplanosmedicos.com.br/wp-content/uploads/2026/03/Hospital-Pitangueiras.webp', name: 'hospital-pitangueiras.webp' },
  { url: 'https://melhoresplanosmedicos.com.br/wp-content/uploads/2026/03/Hospital-Carlos-Chagas.webp', name: 'hospital-carlos-chagas.webp' },
  { url: 'https://melhoresplanosmedicos.com.br/wp-content/uploads/2026/03/Hospital-Vitoria-Analia-Franco.webp', name: 'hospital-vitoria-analia-franco.webp' },
  { url: 'https://melhoresplanosmedicos.com.br/wp-content/uploads/2026/03/Hospital-Evangelico-2-scaled.webp', name: 'hospital-evangelico.webp' }
];

async function downloadAll() {
  for (const item of urls) {
    try {
      const res = await fetch(item.url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      writeFileSync(join(raiz, 'img', item.name), buf);
      console.log('Baixado:', item.name, buf.length, 'bytes');
    } catch (e) {
      console.error('Erro em', item.url, e.message);
    }
  }
}

downloadAll();
