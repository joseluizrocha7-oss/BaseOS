'use strict';

const http = require('node:http');
const crypto = require('node:crypto');

function health() {
  return {
    ok: true,
    service: 'baseos-app-node',
  };
}

function criarServidor({ token } = {}) {
  if (typeof token !== 'string' || token.length < 32) throw new Error('Configure um token de serviço com pelo menos 32 caracteres.');
  const expected = crypto.createHash('sha256').update(`Bearer ${token}`).digest();
  const reply = (res, status, body) => {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store', 'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'; frame-ancestors 'none'" });
    res.end(JSON.stringify(body));
  };
  const server = http.createServer({ maxHeaderSize: 8192 }, async (req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (url.pathname === '/health') return reply(res, req.method === 'GET' ? 200 : 405,
        req.method === 'GET' ? health() : { erro: 'Método não permitido.' });
      if (url.pathname !== '/api/mensagens') return reply(res, 404, { erro: 'Recurso não encontrado.' });
      if (req.method !== 'POST') return reply(res, 405, { erro: 'Método não permitido.' });
      const actual = crypto.createHash('sha256').update(req.headers.authorization || '').digest();
      if (!crypto.timingSafeEqual(actual, expected)) return reply(res, 401, { erro: 'Acesso não autorizado.' });
      if ((req.headers['content-type'] || '').split(';')[0].trim() !== 'application/json') {
        return reply(res, 415, { erro: 'Envie application/json.' });
      }
      const body = await new Promise((resolve, reject) => {
        let bytes = 0;
        const chunks = [];
        req.on('data', chunk => {
          bytes += chunk.length;
          if (bytes > 16384) {
            chunks.length = 0;
            reject(Object.assign(new Error('Payload excessivo.'), { status: 413 }));
          } else chunks.push(chunk);
        });
        req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        req.on('error', reject);
      });
      let data;
      try { data = JSON.parse(body); } catch { return reply(res, 400, { erro: 'JSON inválido.' }); }
      if (!data || Array.isArray(data) || typeof data !== 'object' || Object.keys(data).length !== 1
        || typeof data.mensagem !== 'string' || !data.mensagem.trim() || data.mensagem.trim().length > 2000) {
        return reply(res, 400, { erro: 'Envie somente mensagem, um texto de 1 a 2000 caracteres.' });
      }
      return reply(res, 200, { mensagem: data.mensagem.trim() });
    } catch (error) {
      if (!res.headersSent) reply(res, error.status === 413 ? 413 : 500,
        { erro: error.status === 413 ? 'Payload excessivo.' : 'Não foi possível concluir.' });
    }
  });
  server.requestTimeout = 15000;
  server.headersTimeout = 10000;
  server.timeout = 15000;
  return server;
}

if (require.main === module) {
  try {
    const server = criarServidor({ token: process.env.APP_SERVICE_TOKEN });
    const port = Number(process.env.PORT || 3000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT inválida.');
    server.listen(port, '127.0.0.1', () => console.log(`API local em http://127.0.0.1:${port}`));
    for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close());
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}

module.exports = { health, criarServidor };
