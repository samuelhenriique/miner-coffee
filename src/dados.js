const CHAVE_ARMAZENAMENTO = 'lanchinho-miner-v2';
const VERSAO_DOS_DADOS = 3;

const PARTICIPANTES_PADRAO = [
    'Samuel',
    'Matheus',
    'Anderson Mazzuchello',
    'Diego',
    'Gustavo Matos',
    'Iza',
    'Julia',
    'Bruno',
    'Alessandro',
    'Luquinha',
    'Pedro'
];

export function carregarEstado() {
    const estadoInicial = criarEstadoInicial();

    try {
        const textoSalvo = localStorage.getItem(CHAVE_ARMAZENAMENTO);
        if (!textoSalvo) return estadoInicial;

        const dadosSalvos = JSON.parse(textoSalvo);
        return {
            version: VERSAO_DOS_DADOS,
            people: Array.isArray(dadosSalvos.people) && dadosSalvos.people.length
                ? dadosSalvos.people
                : estadoInicial.people,
            months: migrarMeses(dadosSalvos.months),
            updatedAt: dadosSalvos.updatedAt || estadoInicial.updatedAt,
            lastBackupAt: dadosSalvos.lastBackupAt || null,
            absences: Array.isArray(dadosSalvos.absences) ? dadosSalvos.absences : []
        };
    } catch {
        return estadoInicial;
    }
}

export function salvarEstado(estado) {
    const estadoAtualizado = {
        ...estado,
        version: VERSAO_DOS_DADOS,
        updatedAt: new Date().toISOString()
    };

    localStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify(estadoAtualizado));
    return estadoAtualizado;
}

/** Marca que os dados atuais foram exportados, sem contar isso como uma alteração. */
export function registrarBackup(estado) {
    const estadoAtualizado = { ...estado, lastBackupAt: estado.updatedAt };
    localStorage.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify(estadoAtualizado));
    return estadoAtualizado;
}

/**
 * Situação do backup para o aviso do topo.
 * Retorna { texto, alerta } — alerta=true quando vale a pena exportar.
 */
export function situacaoDoBackup(estado, agora = new Date()) {
    if (!estado.lastBackupAt) return { texto: 'Sem backup', alerta: true };
    if (estado.updatedAt > estado.lastBackupAt) return { texto: 'Alterações sem backup', alerta: true };

    const dias = Math.floor((agora - new Date(estado.lastBackupAt)) / 86400000);
    if (dias <= 0) return { texto: 'Backup hoje', alerta: false };
    if (dias === 1) return { texto: 'Backup ontem', alerta: false };
    return { texto: `Backup há ${dias} dias`, alerta: dias > 14 };
}

/**
 * Versões antigas guardavam cada mês com a chave "AAAA-MM|tamanho", então o
 * mesmo mês podia aparecer mais de uma vez e contar em dobro no histórico.
 * Agora a chave é só "AAAA-MM": quando há duplicatas, fica a gerada por último.
 */
export function migrarMeses(meses) {
    if (!meses || typeof meses !== 'object') return {};

    const migrados = {};

    Object.entries(meses).forEach(([chave, dados]) => {
        if (!dados || typeof dados !== 'object') return;

        const mes = typeof dados.month === 'string' ? dados.month : chave.split('|')[0];
        if (!/^\d{4}-\d{2}$/.test(mes)) return;

        const atual = migrados[mes];
        if (!atual || String(dados.generatedAt || '') > String(atual.generatedAt || '')) {
            migrados[mes] = { ...dados, month: mes };
        }
    });

    return migrados;
}

export function baixarBackup(estado) {
    const arquivo = new Blob([JSON.stringify(estado, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');

    link.href = URL.createObjectURL(arquivo);
    link.download = `backup-lanchinho-miner-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
}

export function lerBackup(arquivo) {
    return new Promise((resolve, reject) => {
        const leitor = new FileReader();

        leitor.onload = () => {
            try {
                const dados = JSON.parse(leitor.result);
                if (!Array.isArray(dados.people) || !dados.months || typeof dados.months !== 'object') {
                    throw new Error('Arquivo de backup inválido.');
                }
                resolve({ ...dados, months: migrarMeses(dados.months) });
            } catch (erro) {
                reject(erro instanceof SyntaxError ? new Error('Arquivo de backup inválido.') : erro);
            }
        };

        leitor.onerror = () => reject(new Error('Não foi possível ler o arquivo de backup.'));
        leitor.readAsText(arquivo);
    });
}

function criarEstadoInicial() {
    return {
        version: VERSAO_DOS_DADOS,
        people: [...PARTICIPANTES_PADRAO],
        months: {},
        absences: [],
        updatedAt: new Date().toISOString()
    };
}
