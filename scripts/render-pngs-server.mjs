import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(__dirname, "..");

const logoSvg = fs.readFileSync(path.join(raiz, "identidade", "logo-abr.svg"), "utf8");
const faviconSvg = fs.readFileSync(path.join(raiz, "identidade", "favicon.svg"), "utf8");

const logoB64 = Buffer.from(logoSvg).toString("base64");
const faviconB64 = Buffer.from(faviconSvg).toString("base64");

const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>PNG Renderer</title>
</head>
<body style="background:transparent;margin:0;">
  <canvas id="cvLogo" width="920" height="192" style="display:none;"></canvas>
  <canvas id="cvFavicon" width="512" height="512" style="display:none;"></canvas>
  <div id="status">Renderizando...</div>

  <script>
    async function run() {
      // 1. Logo
      const imgLogo = new Image();
      imgLogo.src = 'data:image/svg+xml;base64,${logoB64}';
      await new Promise(r => imgLogo.onload = r);
      const cv1 = document.getElementById('cvLogo');
      const ctx1 = cv1.getContext('2d');
      ctx1.drawImage(imgLogo, 0, 0, 920, 192);
      const logoPng = cv1.toDataURL('image/png');

      // 2. Favicon
      const imgFav = new Image();
      imgFav.src = 'data:image/svg+xml;base64,${faviconB64}';
      await new Promise(r => imgFav.onload = r);
      const cv2 = document.getElementById('cvFavicon');
      const ctx2 = cv2.getContext('2d');
      ctx2.drawImage(imgFav, 0, 0, 512, 512);
      const faviconPng = cv2.toDataURL('image/png');

      // Send to server
      const res = await fetch('/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logoPng, faviconPng })
      });
      const data = await res.json();
      document.getElementById('status').innerText = 'CONCLUÍDO COM SUCESSO: ' + data.status;
    }
    run();
  </script>
</body>
</html>`;

const server = http.createServer((req, res) => {
  if (req.url === "/" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(html);
    return;
  }

  if (req.url === "/save" && req.method === "POST") {
    let body = "";
    req.on("data", chunk => body += chunk);
    req.on("end", () => {
      try {
        const { logoPng, faviconPng } = JSON.parse(body);
        
        // Save Logo PNG
        const logoData = logoPng.replace(/^data:image\/png;base64,/, "");
        fs.writeFileSync(path.join(raiz, "identidade", "logo-abr.png"), Buffer.from(logoData, "base64"));
        fs.writeFileSync(path.join(raiz, "sites", "lp-amil-sp", "img", "logo-abr.png"), Buffer.from(logoData, "base64"));

        // Save Favicon PNG
        const favData = faviconPng.replace(/^data:image\/png;base64,/, "");
        fs.writeFileSync(path.join(raiz, "identidade", "favicon.png"), Buffer.from(favData, "base64"));
        fs.writeFileSync(path.join(raiz, "sites", "lp-amil-sp", "img", "favicon.png"), Buffer.from(favData, "base64"));
        fs.writeFileSync(path.join(raiz, "sites", "lp-amil-sp", "favicon.png"), Buffer.from(favData, "base64"));

        console.log("LOGOS E FAVICONS PNG SALVOS COM SUCESSO!");
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ status: "OK", timestamp: Date.now() }));

        setTimeout(() => {
          server.close();
          process.exit(0);
        }, 500);
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end();
});

server.listen(8999, "127.0.0.1", () => {
  console.log("Server listening on http://127.0.0.1:8999");
});
