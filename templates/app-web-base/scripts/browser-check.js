'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { execFile } = require('node:child_process');

function conferirResultado(html) {
  if (!/<pre id="baseos-e2e-result">PASS:form,complete,delete,text,labels<\/pre>/.test(html)) {
    const status = /<pre id="baseos-e2e-result">(RUNNING|FAIL:(?:labels|text|complete|delete|form))<\/pre>/.exec(html);
    throw new Error(`O navegador não comprovou a interação esperada${status ? ` (${status[1]})` : ''}.`);
  }
  return true;
}
function encontrarNavegador() {
  const paths = [process.env.BASEOS_BROWSER,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  const browser = paths.find(file => file && path.isAbsolute(file) && fs.existsSync(file));
  if (!browser) throw new Error('Navegador não encontrado. Instale Chromium/Chrome/Edge aprovado ou configure BASEOS_BROWSER.');
  return browser;
}
async function verificar() {
  const root = path.resolve(__dirname, '..');
  if (!fs.existsSync(path.join(root, 'dist/index.html'))) throw new Error('Execute o build antes do E2E.');
  const browser = encontrarNavegador();
  const routes = new Map([
    ['/', ['dist/index.html', 'text/html']], ['/style.css', ['dist/style.css', 'text/css']],
    ['/model.mjs', ['dist/model.mjs', 'text/javascript']], ['/app.mjs', ['dist/app.mjs', 'text/javascript']],
    ['/checks/browser.html', ['checks/browser.html', 'text/html']], ['/checks/browser.mjs', ['checks/browser.mjs', 'text/javascript']],
  ]);
  const server = http.createServer((req, res) => {
    const route = routes.get(req.url);
    if (!route) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': `${route[1]}; charset=utf-8`, 'cache-control': 'no-store' });
    res.end(fs.readFileSync(path.join(root, route[0])));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'baseos-browser-'));
  try {
    const html = await new Promise((resolve, reject) => {
      execFile(browser, ['--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
        `--user-data-dir=${profile}`, '--dump-dom', '--virtual-time-budget=5000',
        `http://127.0.0.1:${server.address().port}/checks/browser.html`],
      { timeout: 30000, maxBuffer: 2 * 1024 * 1024, windowsHide: true }, (error, stdout) => error ? reject(new Error('Navegador falhou ou excedeu o tempo.')) : resolve(stdout));
    });
    conferirResultado(html);
    console.log('E2E verde: formulário, conclusão, remoção, texto seguro e rótulos.');
  } finally {
    await new Promise(resolve => server.close(resolve));
    // Diretório exclusivo desta execução, nunca perfil pessoal do navegador.
    if (path.dirname(path.resolve(profile)) === path.resolve(os.tmpdir()) && path.basename(profile).startsWith('baseos-browser-')) {
      try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }); } catch { /* locks do navegador: temporário pode permanecer */ }
    }
  }
}
if (require.main === module) verificar().catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { conferirResultado, encontrarNavegador, verificar };
