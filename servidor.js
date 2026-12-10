// Servidor local simples para desenvolvimento: `npm start`.
// Os módulos JavaScript precisam ser servidos por HTTP; abrir o index.html direto não funciona.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(fileURLToPath(new URL('.', import.meta.url)));
const PORTA = Number(process.env.PORT) || 8000;

const TIPOS = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
};

createServer(async (requisicao, resposta) => {
    const caminho = decodeURIComponent(new URL(requisicao.url, 'http://localhost').pathname);
    const arquivo = normalize(join(RAIZ, caminho.endsWith('/') ? `${caminho}index.html` : caminho));

    if (arquivo !== RAIZ && !arquivo.startsWith(RAIZ + sep)) {
        resposta.writeHead(403).end('Acesso negado');
        return;
    }

    try {
        const conteudo = await readFile(arquivo);
        resposta.writeHead(200, { 'Content-Type': TIPOS[extname(arquivo)] || 'application/octet-stream' });
        resposta.end(conteudo);
    } catch {
        resposta.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Arquivo não encontrado');
    }
}).listen(PORTA, '127.0.0.1', () => {
    console.log(`Lanchinho Miner rodando em http://localhost:${PORTA}`);
});
