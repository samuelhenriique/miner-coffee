// Feriados, folgas da equipe e ausências de pessoas.
// Uma ausência é { id, nome, inicio, fim } com datas 'AAAA-MM-DD' (inclusive).
// Quando nome === TODA_A_EQUIPE, é uma folga: a sexta fica sem café para todos.

export const TODA_A_EQUIPE = '*';

const FERIADOS_FIXOS = {
    '01-01': 'Confraternização Universal',
    '04-21': 'Tiradentes',
    '05-01': 'Dia do Trabalho',
    '09-07': 'Independência do Brasil',
    '10-12': 'Nossa Senhora Aparecida',
    '11-02': 'Finados',
    '11-15': 'Proclamação da República',
    '11-20': 'Dia da Consciência Negra',
    '12-25': 'Natal'
};

const cacheDeFeriados = new Map();

/** Feriados nacionais do Brasil no ano: { 'AAAA-MM-DD': 'Nome' }. */
export function feriadosNacionais(ano) {
    if (cacheDeFeriados.has(ano)) return cacheDeFeriados.get(ano);

    const feriados = {};
    Object.entries(FERIADOS_FIXOS).forEach(([diaMes, nome]) => {
        feriados[`${ano}-${diaMes}`] = nome;
    });

    const pascoa = domingoDePascoa(ano);
    feriados[somarDias(pascoa, -2)] = 'Sexta-feira Santa';
    feriados[somarDias(pascoa, -48)] = 'Carnaval';
    feriados[somarDias(pascoa, -47)] = 'Carnaval';
    feriados[somarDias(pascoa, 60)] = 'Corpus Christi';

    cacheDeFeriados.set(ano, feriados);
    return feriados;
}

/** Por que não tem café nessa data (feriado ou folga), ou null se tem. */
export function motivoSemCafe(dataISO, ausencias = []) {
    const feriado = feriadosNacionais(Number(dataISO.slice(0, 4)))[dataISO];
    if (feriado) return feriado;

    const folga = ausencias.find(ausencia => (
        ausencia.nome === TODA_A_EQUIPE && ausencia.inicio <= dataISO && dataISO <= ausencia.fim
    ));
    return folga ? 'Folga da equipe' : null;
}

export function estaAusente(nome, dataISO, ausencias = []) {
    return ausencias.some(ausencia => (
        ausencia.nome === nome && ausencia.inicio <= dataISO && dataISO <= ausencia.fim
    ));
}

// Algoritmo de Meeus/Jones/Butcher para o domingo de Páscoa (calendário gregoriano).
function domingoDePascoa(ano) {
    const a = ano % 19;
    const b = Math.floor(ano / 100);
    const c = ano % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mes = Math.floor((h + l - 7 * m + 114) / 31);
    const dia = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(ano, mes - 1, dia);
}

function somarDias(data, dias) {
    const nova = new Date(data);
    nova.setDate(nova.getDate() + dias);
    const ano = nova.getFullYear();
    const mes = String(nova.getMonth() + 1).padStart(2, '0');
    const dia = String(nova.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
}
