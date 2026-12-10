import { formatarData, nomeDoMes } from './datas.js';
import { motivoSemCafe } from './calendario.js';

// Mesmo visual dos cartões da tela: fundo claro, cartões brancos,
// data grande em laranja à esquerda e os nomes em lista.
const CORES = {
    fundo: '#f6f5f3',
    cartao: '#ffffff',
    borda: '#ebe7e3',
    laranja: '#ff8c42',
    laranjaEscuro: '#e8702a',
    laranjaClaro: '#fff4ec',
    texto: '#1f2328',
    textoMedio: '#57606a',
    textoSuave: '#8c959f'
};

const FONTE = 'Segoe UI, Inter, Arial, sans-serif';
const LARGURA = 1080;
const MARGEM = 72;
const TOPO = 330;
const ESPACO_ENTRE_CARTOES = 24;
const RODAPE = 150;
const ALTURA_DA_LINHA = 46;

export function baixarBannerDoMes({ semanas, mes, ausencias = [] }) {
    const canvas = document.createElement('canvas');
    const altura = calcularAlturaDoBanner(semanas);
    const ctx = canvas.getContext('2d');

    canvas.width = LARGURA;
    canvas.height = altura;

    ctx.fillStyle = CORES.fundo;
    ctx.fillRect(0, 0, LARGURA, altura);

    desenharCabecalho(ctx, mes);

    let y = TOPO;
    semanas.forEach(semana => {
        const feriado = semana.semCafe || motivoSemCafe(semana.date, ausencias);
        const alturaDesteCartao = alturaDoCartao(semana);
        desenharCartao(ctx, { semana, y, altura: alturaDesteCartao, feriado });
        y += alturaDesteCartao + ESPACO_ENTRE_CARTOES;
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = CORES.textoMedio;
    ctx.font = `500 26px ${FONTE}`;
    ctx.fillText('Bom café e boa conversa! ☕', LARGURA / 2, altura - 70);

    const link = document.createElement('a');
    link.download = `lanchinho-miner-${mes}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
}

export function calcularAlturaDoBanner(semanas) {
    const conteudo = semanas.reduce((total, semana) => total + alturaDoCartao(semana) + ESPACO_ENTRE_CARTOES, 0);
    return Math.max(1350, TOPO + conteudo - ESPACO_ENTRE_CARTOES + RODAPE);
}

function alturaDoCartao(semana) {
    const pessoas = semana.groups.flat().length;
    return Math.max(150, 56 + pessoas * ALTURA_DA_LINHA);
}

function desenharCabecalho(ctx, mes) {
    ctx.textAlign = 'left';

    ctx.fillStyle = CORES.laranja;
    retanguloArredondado(ctx, MARGEM, 90, 64, 64, 18);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 34px ${FONTE}`;
    ctx.textAlign = 'center';
    ctx.fillText('☕', MARGEM + 32, 134);

    ctx.textAlign = 'left';
    ctx.fillStyle = CORES.laranjaEscuro;
    ctx.font = `700 22px ${FONTE}`;
    ctx.fillText('LANCHINHO MINER · CAFÉ DE SEXTA', MARGEM + 88, 116);
    ctx.fillStyle = CORES.textoSuave;
    ctx.font = `500 22px ${FONTE}`;
    ctx.fillText('Grupos do mês', MARGEM + 88, 146);

    ctx.fillStyle = CORES.texto;
    ctx.font = `800 76px ${FONTE}`;
    ctx.fillText(nomeDoMes(mes), MARGEM, 256);

    ctx.fillStyle = CORES.laranja;
    retanguloArredondado(ctx, MARGEM, 284, 96, 8, 4);
    ctx.fill();
}

function desenharCartao(ctx, { semana, y, altura, feriado }) {
    const x = MARGEM;
    const largura = LARGURA - MARGEM * 2;
    const larguraDaData = 230;

    ctx.save();
    if (feriado) ctx.globalAlpha = 0.45;

    ctx.fillStyle = CORES.cartao;
    retanguloArredondado(ctx, x, y, largura, altura, 22);
    ctx.fill();
    ctx.strokeStyle = CORES.borda;
    ctx.lineWidth = 2;
    if (feriado) ctx.setLineDash([10, 8]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Faixa da data
    ctx.save();
    retanguloArredondado(ctx, x, y, largura, altura, 22);
    ctx.clip();
    ctx.fillStyle = feriado ? '#f1f3f5' : CORES.laranjaClaro;
    ctx.fillRect(x, y, larguraDaData, altura);
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = feriado ? CORES.textoSuave : CORES.laranjaEscuro;
    ctx.font = `800 54px ${FONTE}`;
    ctx.fillText(formatarData(semana.date, { year: undefined }), x + 34, y + altura / 2 + 8);
    ctx.fillStyle = CORES.textoSuave;
    ctx.font = `500 22px ${FONTE}`;
    ctx.fillText('sexta-feira', x + 36, y + altura / 2 + 42);

    // Nomes
    const nomes = semana.groups.flat();
    const inicioDosNomes = y + (altura - nomes.length * ALTURA_DA_LINHA) / 2 + 31;
    ctx.font = `600 30px ${FONTE}`;
    nomes.forEach((nome, indice) => {
        const linhaY = inicioDosNomes + indice * ALTURA_DA_LINHA;
        ctx.fillStyle = CORES.laranja;
        ctx.beginPath();
        ctx.arc(x + larguraDaData + 44, linhaY - 10, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = CORES.texto;
        ctx.fillText(nome, x + larguraDaData + 66, linhaY);
    });

    ctx.restore();

    if (feriado) {
        const texto = feriado === 'Folga da equipe' ? 'Folga da equipe' : `Feriado · ${feriado}`;
        ctx.font = `700 26px ${FONTE}`;
        const larguraDoSelo = ctx.measureText(texto).width + 56;
        const seloX = x + larguraDaData + (largura - larguraDaData - larguraDoSelo) / 2;
        const seloY = y + altura / 2 - 26;

        ctx.fillStyle = CORES.laranjaClaro;
        retanguloArredondado(ctx, seloX, seloY, larguraDoSelo, 52, 26);
        ctx.fill();
        ctx.strokeStyle = '#ffd2b3';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = CORES.laranjaEscuro;
        ctx.textAlign = 'center';
        ctx.fillText(texto, seloX + larguraDoSelo / 2, seloY + 35);
    }
}

function retanguloArredondado(ctx, x, y, largura, altura, raio) {
    ctx.beginPath();
    ctx.moveTo(x + raio, y);
    ctx.arcTo(x + largura, y, x + largura, y + altura, raio);
    ctx.arcTo(x + largura, y + altura, x, y + altura, raio);
    ctx.arcTo(x, y + altura, x, y, raio);
    ctx.arcTo(x, y, x + largura, y, raio);
    ctx.closePath();
}
