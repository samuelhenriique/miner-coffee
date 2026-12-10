import { estaAusente, motivoSemCafe } from './calendario.js';
import { dataParaISO, obterSextasDoMes } from './datas.js';

export function criarChaveDoMes(mes) {
    return mes;
}

export function gerarGruposDoMes({ mes, pessoas, tamanhoGrupo, mesesSalvos, ausencias = [] }) {
    const [ano, numeroMes] = mes.split('-').map(Number);
    const datas = obterSextasDoMes(ano, numeroMes).map(dataParaISO);
    const historico = { ...mesesSalvos };
    delete historico[criarChaveDoMes(mes)];

    const inicioDoMes = `${mes}-01`;
    const { quantidades, ultimasDatas } = obterHistorico(inicioDoMes, pessoas, [], historico);
    const paresRecentes = contarParesRecentes(historico, inicioDoMes);
    const datasComCafe = datas.filter(data => !motivoSemCafe(data, ausencias));
    const tamanhos = distribuirPessoasExtras(pessoas.length, datasComCafe.length, tamanhoGrupo);

    // Monta várias opções igualmente justas e fica com a que menos repete duplas.
    let melhor = null;
    for (let tentativa = 0; tentativa < 60; tentativa += 1) {
        const opcao = montarMes({
            datas, pessoas, tamanhos, ausencias, quantidades, pares: new Map(paresRecentes),
            // Na 1ª tentativa, quem foi há mais tempo tem preferência; nas outras, só a quantidade conta.
            ultimasDatas: tentativa === 0 ? ultimasDatas : null
        });
        if (!melhor || opcao.custo < melhor.custo) melhor = opcao;
        if (melhor.custo === 0) break;
    }
    return melhor.semanas;
}

function montarMes({ datas, pessoas, tamanhos, ausencias, quantidades, ultimasDatas, pares }) {
    const prioridade = new Map(
        embaralhar(pessoas)
            .sort((a, b) => (quantidades[a] - quantidades[b]) || (ultimasDatas ? ultimasDatas[a].localeCompare(ultimasDatas[b]) : 0))
            .map((pessoa, indice) => [pessoa, indice])
    );
    let custo = 0;
    const noMes = Object.fromEntries(pessoas.map(pessoa => [pessoa, 0]));
    const ultimaNoMes = Object.fromEntries(pessoas.map(pessoa => [pessoa, '']));
    let indiceComCafe = 0;

    const semanas = datas.map((data, indice) => {
        const semCafe = motivoSemCafe(data, ausencias);
        if (semCafe) return { date: data, weekNumber: indice + 1, groups: [], semCafe };

        const tamanho = tamanhos[indiceComCafe++];
        const grupo = [];

        while (grupo.length < tamanho) {
            const candidatos = pessoas.filter(pessoa => !grupo.includes(pessoa) && !estaAusente(pessoa, data, ausencias));
            if (candidatos.length === 0) break;

            // Justiça primeiro (quem participou menos no mês; quem repete é quem foi há mais tempo)
            // e o histórico; depois, quem menos tomou café recentemente com quem já está no grupo.
            candidatos.sort((a, b) => (
                (noMes[a] - noMes[b])
                || ultimaNoMes[a].localeCompare(ultimaNoMes[b])
                || (quantidades[a] - quantidades[b])
                || (penalidadeDePares(a, grupo, pares) - penalidadeDePares(b, grupo, pares))
                || (prioridade.get(a) - prioridade.get(b))
            ));

            const escolhida = candidatos[0];
            custo += penalidadeDePares(escolhida, grupo, pares);
            grupo.forEach(colega => somarPar(pares, escolhida, colega));
            grupo.push(escolhida);
            noMes[escolhida] += 1;
            ultimaNoMes[escolhida] = data;
        }

        return { date: data, weekNumber: indice + 1, groups: [grupo] };
    });

    return { semanas, custo };
}

/** Texto pronto para colar no WhatsApp/Teams com os grupos do mês. */
export function textoDosGrupos(semanas, tituloDoMes) {
    const linhas = semanas.map(semana => {
        const [, mes, dia] = semana.date.split('-');
        if (semana.semCafe) return `• ${dia}/${mes} · sem café (${semana.semCafe})`;
        return `• ${dia}/${mes} · ${juntarNomes(semana.groups.flat())}`;
    });

    return [`☕ Café de sexta · ${tituloDoMes}`, '', ...linhas].join('\n');
}

export function juntarNomes(nomes) {
    if (nomes.length <= 1) return nomes.join('');
    return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
}

/** Primeira sexta com grupo a partir de hoje, olhando todos os meses salvos. */
export function proximoCafe(mesesSalvos, hojeISO, ausencias = []) {
    return Object.values(mesesSalvos)
        .flatMap(dados => (Array.isArray(dados?.weekGroups) ? dados.weekGroups : []))
        .filter(semana => semana?.date >= hojeISO && semana.groups?.flat().length && !semana.semCafe && !motivoSemCafe(semana.date, ausencias))
        .sort((a, b) => a.date.localeCompare(b.date))[0] || null;
}

/** Datas em que a pessoa aparece, em todos os meses salvos, em ordem. */
export function datasDaPessoa(mesesSalvos, nome) {
    return Object.values(mesesSalvos)
        .flatMap(dados => (Array.isArray(dados?.weekGroups) ? dados.weekGroups : []))
        .filter(semana => semana?.groups?.flat().includes(nome))
        .map(semana => semana.date)
        .sort();
}

/**
 * Diz, para cada vaga do mês, se é a 1ª, 2ª... participação daquela pessoa no mês.
 * Retorna uma lista paralela a semanas[i].groups[j][k] com { nome, vez }.
 * Também devolve quem aparece mais de uma vez, para o resumo do mês.
 */
export function marcarRepeticoes(semanas) {
    const contagem = {};
    const marcadas = semanas.map(semana => semana.groups.map(grupo => grupo.map(nome => {
        contagem[nome] = (contagem[nome] || 0) + 1;
        return { nome, vez: contagem[nome] };
    })));
    const repetidos = Object.keys(contagem).filter(nome => contagem[nome] > 1);

    return { marcadas, repetidos, contagem };
}

export function trocarIntegrante({ semanas, indiceSemana, indiceGrupo, novosMembros, ausencias = [] }) {
    const grupoOriginal = semanas[indiceSemana]?.groups?.[indiceGrupo];
    if (!grupoOriginal) throw new Error('O grupo que você tentou editar não foi encontrado.');

    if (new Set(novosMembros).size !== novosMembros.length) {
        throw new Error('Uma pessoa não pode aparecer duas vezes no mesmo grupo.');
    }

    const removidos = grupoOriginal.filter(pessoa => !novosMembros.includes(pessoa));
    const adicionados = novosMembros.filter(pessoa => !grupoOriginal.includes(pessoa));

    if (removidos.length === 0 && adicionados.length === 0) return copiarSemanas(semanas);

    if (novosMembros.length !== grupoOriginal.length || removidos.length !== 1 || adicionados.length !== 1) {
        throw new Error('Troque uma pessoa por vez: remova um integrante e adicione outro.');
    }

    const [pessoaRemovida] = removidos;
    const [pessoaAdicionada] = adicionados;
    const dataEditada = semanas[indiceSemana].date;

    if (estaAusente(pessoaAdicionada, dataEditada, ausencias)) {
        throw new Error(`${pessoaAdicionada} está ausente nessa data.`);
    }

    const semanasAtualizadas = copiarSemanas(semanas);
    const outraVaga = encontrarOutraVaga({
        semanas: semanasAtualizadas,
        pessoa: pessoaAdicionada,
        substituta: pessoaRemovida,
        indiceSemanaEditada: indiceSemana,
        indiceGrupoEditado: indiceGrupo,
        ausencias
    });

    if (!outraVaga) {
        throw new Error(`${pessoaAdicionada} não possui outra vaga disponível neste mês para trocar com ${pessoaRemovida}.`);
    }

    semanasAtualizadas[outraVaga.indiceSemana].groups[outraVaga.indiceGrupo][outraVaga.indiceMembro] = pessoaRemovida;
    semanasAtualizadas[indiceSemana].groups[indiceGrupo] = [...novosMembros];
    return semanasAtualizadas;
}

function distribuirPessoasExtras(totalPessoas, totalSemanas, tamanhoBase) {
    const tamanhos = Array(totalSemanas).fill(tamanhoBase);
    let extras = Math.max(0, totalPessoas - totalSemanas * tamanhoBase);
    const semanasFinais = Math.min(2, totalSemanas);

    for (let indice = 0; extras > 0; indice += 1) {
        tamanhos[totalSemanas - 1 - (indice % semanasFinais)] += 1;
        extras -= 1;
    }

    return tamanhos;
}

function obterHistorico(data, pessoas, semanasEmCriacao, mesesSalvos) {
    const quantidades = Object.fromEntries(pessoas.map(pessoa => [pessoa, 0]));
    const ultimasDatas = Object.fromEntries(pessoas.map(pessoa => [pessoa, '']));

    juntarSemanas(semanasEmCriacao, mesesSalvos)
        .filter(semana => semana.date < data)
        .forEach(semana => {
            semana.groups.flat().forEach(pessoa => {
                quantidades[pessoa] = (quantidades[pessoa] || 0) + 1;
                if (!ultimasDatas[pessoa] || semana.date > ultimasDatas[pessoa]) {
                    ultimasDatas[pessoa] = semana.date;
                }
            });
        });

    return { quantidades, ultimasDatas };
}

function juntarSemanas(semanasEmCriacao, mesesSalvos) {
    const semanasSalvas = Object.values(mesesSalvos).flatMap(dadosDoMes => (
        Array.isArray(dadosDoMes.weekGroups)
            ? dadosDoMes.weekGroups.filter(semana => semana?.date && Array.isArray(semana.groups))
            : []
    ));

    return [...semanasSalvas, ...semanasEmCriacao];
}

function encontrarOutraVaga({ semanas, pessoa, substituta, indiceSemanaEditada, indiceGrupoEditado, ausencias = [] }) {
    const vagas = [];

    semanas.forEach((semana, indiceSemana) => {
        semana.groups.forEach((grupo, indiceGrupo) => {
            const grupoEditado = indiceSemana === indiceSemanaEditada && indiceGrupo === indiceGrupoEditado;
            if (grupoEditado || grupo.includes(substituta) || estaAusente(substituta, semana.date, ausencias)) return;

            grupo.forEach((membro, indiceMembro) => {
                if (membro === pessoa) vagas.push({ indiceSemana, indiceGrupo, indiceMembro });
            });
        });
    });

    vagas.sort((a, b) => (
        Math.abs(a.indiceSemana - indiceSemanaEditada) - Math.abs(b.indiceSemana - indiceSemanaEditada)
    ));
    return vagas[0];
}

// Quantas vezes cada dupla tomou café junta nos últimos 4 meses antes do mês gerado.
function contarParesRecentes(mesesSalvos, inicioDoMes) {
    const [ano, mes] = inicioDoMes.split('-').map(Number);
    const limite = dataParaISO(new Date(ano, mes - 5, 1));
    const pares = new Map();

    juntarSemanas([], mesesSalvos)
        .filter(semana => semana.date >= limite && semana.date < inicioDoMes)
        .forEach(semana => semana.groups.forEach(grupo => {
            grupo.forEach((pessoa, indice) => grupo.slice(indice + 1).forEach(colega => somarPar(pares, pessoa, colega)));
        }));

    return pares;
}

function chaveDoPar(a, b) {
    return a < b ? `${a}|${b}` : `${b}|${a}`;
}

function somarPar(pares, a, b) {
    const chave = chaveDoPar(a, b);
    pares.set(chave, (pares.get(chave) || 0) + 1);
}

function penalidadeDePares(pessoa, grupo, pares) {
    return grupo.reduce((total, colega) => total + (pares.get(chaveDoPar(pessoa, colega)) || 0), 0);
}

function copiarSemanas(semanas) {
    return semanas.map(semana => ({
        ...semana,
        groups: semana.groups.map(grupo => [...grupo])
    }));
}

function embaralhar(itens) {
    const copia = [...itens];
    for (let indice = copia.length - 1; indice > 0; indice -= 1) {
        const sorteado = Math.floor(Math.random() * (indice + 1));
        [copia[indice], copia[sorteado]] = [copia[sorteado], copia[indice]];
    }
    return copia;
}
