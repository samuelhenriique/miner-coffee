import { TODA_A_EQUIPE, estaAusente, motivoSemCafe } from './calendario.js';
import { dataParaISO, formatarData, nomeDoMes } from './datas.js';
import { marcarRepeticoes } from './grupos.js';
import { icone } from './icones.js';

// Horário do café de sexta, usado no contador regressivo (24h).
const HORARIO_DO_CAFE = { hora: 15, minuto: 0 };

export function participanteExiste(pessoas, nome) {
    const nomeNormalizado = nome.toLocaleLowerCase('pt-BR');
    return pessoas.some(pessoa => pessoa.toLocaleLowerCase('pt-BR') === nomeNormalizado);
}

export function ordenarParticipantes(pessoas) {
    return [...pessoas].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

/**
 * contagemMes: participações de cada pessoa no mês aberto.
 * contagemRecente: participações nos 3 meses anteriores (para a dica ao passar o mouse).
 */
export function mostrarParticipantes(pessoas, { contagemMes = {}, contagemRecente = {} } = {}) {
    const maximo = Math.max(1, ...pessoas.map(pessoa => contagemMes[pessoa] || 0));

    porId('people-list').innerHTML = pessoas.map(pessoa => {
        const noMes = contagemMes[pessoa] || 0;
        const recentes = contagemRecente[pessoa] || 0;
        const dica = `${pessoa}: ${vezes(noMes)} neste mês · ${vezes(recentes)} nos 3 meses anteriores`;

        return `
            <li class="participant-item" data-nome="${escaparHtml(pessoa)}" title="${escaparHtml(dica)}">
                <span class="participant-name">${escaparHtml(pessoa)}</span>
                <span class="participacao" aria-label="${escaparHtml(vezes(noMes))} neste mês">
                    <span class="participacao-barra"><span style="width:${(noMes / maximo) * 100}%"></span></span>
                    <span class="participacao-numero">${noMes}</span>
                </span>
                <button class="btn-remove" data-name="${escaparHtml(pessoa)}" title="Remover participante" aria-label="Remover ${escaparHtml(pessoa)}" type="button">
                    ${icone('lixeira')}
                </button>
            </li>
        `;
    }).join('');
}

let ausenciasAtuais = [];

/** Ausências e folgas usadas para avisos nos cartões. */
export function definirAusencias(ausencias) {
    ausenciasAtuais = ausencias || [];
}

/** Sexta que tem café de verdade (não é feriado/folga e tem gente). */
function temCafe(semana) {
    return !semana.semCafe && !motivoSemCafe(semana.date, ausenciasAtuais) && semana.groups.flat().length > 0;
}

export function mostrarGrupos(semanas) {
    if (!Array.isArray(semanas) || semanas.length === 0) {
        limparGrupos();
        return;
    }

    const { repetidos, contagem } = marcarRepeticoes(semanas);
    const totalDeVagas = semanas.reduce((total, semana) => total + semana.groups.flat().length, 0);
    const totalDePessoas = Object.keys(contagem).length;
    const partes = [`${totalDeVagas} vagas`, `${totalDePessoas} pessoas`];

    if (repetidos.length) {
        const maximo = Math.max(...repetidos.map(nome => contagem[nome]));
        const comoVezes = maximo === 2 ? 'duas vezes' : 'mais de uma vez';
        partes.push(`${repetidos.length} ${repetidos.length === 1 ? 'participa' : 'participam'} ${comoVezes}`);
    }

    porId('resumo-mes').textContent = partes.join(' · ');
    porId('groups-display').innerHTML = barraDoMes(semanas) + gradeDeGrupos(semanas, { editavel: true });
    porId('rodape-grupos').innerHTML = rodapeDoMes(semanas);
}

/** Rodapé do bloco de grupos: último café, quantos faltam e quem ainda não foi. */
function rodapeDoMes(semanas) {
    const hojeISO = dataParaISO(new Date());
    const comCafe = semanas.filter(temCafe);
    const realizadas = comCafe.filter(semana => semana.date < hojeISO);
    const futuras = comCafe.filter(semana => semana.date >= hojeISO);
    const ultima = realizadas[realizadas.length - 1];
    const jaForam = new Set(realizadas.flatMap(semana => semana.groups.flat()));
    const aindaNao = [...new Set(futuras.flatMap(semana => semana.groups.flat()))]
        .filter(nome => !jaForam.has(nome));

    const itens = [
        {
            rotulo: 'Último café',
            valor: ultima ? formatarData(ultima.date, { year: undefined }) : '—',
            detalhe: ultima ? listaDeNomes(ultima.groups.flat()) : 'Nenhum café ainda neste mês'
        },
        {
            rotulo: 'Faltam',
            valor: String(futuras.length),
            detalhe: futuras.length === 1 ? 'café neste mês' : futuras.length ? 'cafés neste mês' : 'Mês concluído'
        },
        {
            rotulo: 'Ainda não foram',
            valor: String(aindaNao.length),
            detalhe: aindaNao.length ? listaDeNomes(aindaNao) : 'Todos já participaram'
        }
    ];

    return itens.map(item => `
        <div class="rodape-item">
            <span class="rodape-rotulo">${item.rotulo}</span>
            <span class="rodape-valor">${escaparHtml(item.valor)}</span>
            <span class="rodape-detalhe" title="${escaparHtml(item.detalhe)}">${escaparHtml(item.detalhe)}</span>
        </div>
    `).join('');
}

function listaDeNomes(nomes) {
    if (nomes.length <= 1) return nomes.join('');
    return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
}


/**
 * Linha que "anda" com o mês, como uma barra de carregamento.
 * Cada sexta-feira vira um marcador; os que já passaram ficam preenchidos.
 */
function barraDoMes(semanas) {
    const [ano, mes] = semanas[0].date.split('-').map(Number);
    const diasNoMes = new Date(ano, mes, 0).getDate();
    const hoje = new Date();
    const hojeISO = dataParaISO(hoje);
    const mesISO = semanas[0].date.slice(0, 7);
    const mesDeHoje = hojeISO.slice(0, 7);

    let diasPassados;
    if (mesISO < mesDeHoje) diasPassados = diasNoMes;
    else if (mesISO > mesDeHoje) diasPassados = 0;
    else diasPassados = hoje.getDate();

    const progresso = (diasPassados / diasNoMes) * 100;
    const posicao = data => ((Number(data.slice(8, 10)) - 0.5) / diasNoMes) * 100;
    const comCafe = semanas.filter(temCafe);
    const proxima = comCafe.find(semana => semana.date >= hojeISO);

    let texto;
    if (mesISO < mesDeHoje) texto = 'Mês encerrado';
    else if (mesISO > mesDeHoje) texto = 'Ainda não começou';
    else texto = `Dia ${diasPassados} de ${diasNoMes}`;

    const realizadas = comCafe.filter(semana => semana.date < hojeISO).length;
    const marcadores = semanas.map(semana => {
        const estado = !temCafe(semana) ? 'folga' : semana.date < hojeISO ? 'feito' : semana === proxima ? 'proximo' : '';
        const dica = formatarData(semana.date, { year: undefined }) + (semana.semCafe ? ` · ${semana.semCafe}` : '');
        return `<span class="progresso-marcador ${estado}" style="left:${posicao(semana.date)}%" title="${escaparHtml(dica)}"></span>`;
    }).join('');

    return `
        ${proxima ? contadorDoCafe(proxima) : ''}
        <div class="progresso-mes" role="progressbar" aria-valuemin="0" aria-valuemax="${diasNoMes}" aria-valuenow="${diasPassados}" aria-label="Andamento do mês">
            <div class="progresso-info">
                <span>${texto}</span>
                <span>${realizadas} de ${comCafe.length} ${comCafe.length === 1 ? 'café realizado' : 'cafés realizados'}</span>
            </div>
            <div class="progresso-trilho">
                <div class="progresso-preenchido" style="width:${progresso}%"></div>
                ${marcadores}
            </div>
        </div>
    `;
}

function contadorDoCafe(semana) {
    const [ano, mes, dia] = semana.date.split('-').map(Number);
    const alvo = new Date(ano, mes - 1, dia, HORARIO_DO_CAFE.hora, HORARIO_DO_CAFE.minuto);
    const horario = `${String(HORARIO_DO_CAFE.hora).padStart(2, '0')}:${String(HORARIO_DO_CAFE.minuto).padStart(2, '0')}`;
    const pessoas = semana.groups.flat();
    const nomes = pessoas.length > 1
        ? `${pessoas.slice(0, -1).join(', ')} e ${pessoas[pessoas.length - 1]}`
        : pessoas.join('');

    return `
        <div class="contador-cafe">
            <div class="contador-texto">
                <span class="contador-rotulo">Próximo café</span>
                <span class="contador-detalhe">${formatarData(semana.date, { year: undefined })} às ${horario} · ${escaparHtml(nomes)}</span>
            </div>
            <div class="contador" data-alvo="${alvo.getTime()}" aria-live="off">${textoDoContador(alvo.getTime())}</div>
        </div>
    `;
}

function textoDoContador(alvo) {
    const restante = alvo - Date.now();
    if (restante <= 0) {
        // Até 2 horas depois do horário, ainda é "hora do café"
        return restante > -2 * 3600000
            ? '<span class="contador-agora">É agora! Bom café ☕</span>'
            : '<span class="contador-agora">Já aconteceu</span>';
    }

    const segundos = Math.floor(restante / 1000);
    const partes = [
        [Math.floor(segundos / 86400), 'dias'],
        [Math.floor((segundos % 86400) / 3600), 'h'],
        [Math.floor((segundos % 3600) / 60), 'min'],
        [segundos % 60, 's']
    ];

    return partes.map(([valor, unidade], indice) => `
        <span class="contador-bloco">
            <span class="contador-numero">${indice === 0 ? valor : String(valor).padStart(2, '0')}</span>
            <span class="contador-unidade">${indice === 0 && valor === 1 ? 'dia' : unidade}</span>
        </span>
    `).join('');
}

let intervaloDoContador = null;

/** Atualiza os contadores na tela a cada segundo. Chame uma vez ao iniciar. */
export function iniciarContador() {
    clearInterval(intervaloDoContador);
    intervaloDoContador = setInterval(() => {
        document.querySelectorAll('.contador[data-alvo]').forEach(contador => {
            contador.innerHTML = textoDoContador(Number(contador.dataset.alvo));
        });
        atualizarMiniContador();
        atualizarVisibilidadeDoMiniContador();
    }, 1000);

    window.addEventListener('scroll', atualizarVisibilidadeDoMiniContador, { passive: true });
}

/** Mini contador do topo. Recebe a sexta do próximo café (ou null). */
export function definirProximoCafe(semana) {
    const mini = porId('contador-mini');
    if (!semana) {
        delete mini.dataset.alvo;
        mini.hidden = true;
        return;
    }

    const [ano, mes, dia] = semana.date.split('-').map(Number);
    mini.dataset.alvo = new Date(ano, mes - 1, dia, HORARIO_DO_CAFE.hora, HORARIO_DO_CAFE.minuto).getTime();
    mini.dataset.mes = semana.date.slice(0, 7);
    atualizarMiniContador();
    atualizarVisibilidadeDoMiniContador();
}

function atualizarMiniContador() {
    const mini = porId('contador-mini');
    if (!mini?.dataset.alvo) return;

    const restante = Number(mini.dataset.alvo) - Date.now();
    let texto;
    if (restante <= 0) {
        texto = restante > -2 * 3600000 ? 'É agora!' : 'Hoje';
    } else {
        const minutos = Math.floor(restante / 60000);
        const dias = Math.floor(minutos / 1440);
        const horas = Math.floor((minutos % 1440) / 60);
        const mins = minutos % 60;
        texto = dias > 0 ? `${dias}d ${horas}h` : horas > 0 ? `${horas}h ${String(mins).padStart(2, '0')}min` : `${mins}min`;
    }

    mini.innerHTML = `${icone('xicara')}<span>${texto}</span>`;
}

// O mini contador só aparece quando o contador grande não está na tela.
function atualizarVisibilidadeDoMiniContador() {
    const mini = porId('contador-mini');
    if (!mini?.dataset.alvo) return;

    const grande = document.querySelector('.content-area .contador-cafe');
    let grandeVisivel = false;
    if (grande && grande.offsetParent !== null) {
        const caixa = grande.getBoundingClientRect();
        const alturaDoTopo = document.querySelector('.topbar').getBoundingClientRect().bottom;
        grandeVisivel = caixa.bottom > alturaDoTopo && caixa.top < window.innerHeight;
    }
    mini.hidden = grandeVisivel;
}

export function mostrarSituacaoDoBackup({ texto, alerta }) {
    porId('status-backup-texto').textContent = texto;
    porId('status-backup').classList.toggle('alerta', alerta);
}

/**
 * Resultados da busca "Quando é a minha vez?".
 * resultados: [{ nome, datas: ['AAAA-MM-DD', ...] }]
 */
export function mostrarResultadosDaBusca(resultados, termo) {
    const caixa = porId('busca-resultados');
    const campo = porId('busca-pessoa');

    if (!termo) {
        caixa.hidden = true;
        campo.setAttribute('aria-expanded', 'false');
        return;
    }

    const hoje = dataParaISO(new Date());
    caixa.innerHTML = resultados.length === 0
        ? `<p class="busca-vazia">Ninguém encontrado para "${escaparHtml(termo)}".</p>`
        : resultados.map(({ nome, datas }) => {
            const futuras = datas.filter(data => data >= hoje);
            const passadas = datas.filter(data => data < hoje).slice(-2);
            const chips = [
                ...passadas.map(data => `<span class="busca-data passada" title="Já foi">${formatarData(data, { year: undefined })}</span>`),
                ...futuras.slice(0, 4).map((data, indice) => `<span class="busca-data ${indice === 0 ? 'proxima' : ''}">${formatarData(data, { year: undefined })}</span>`)
            ].join('');
            const resumo = futuras.length
                ? `Próxima vez: <strong>${formatarData(futuras[0], { weekday: 'long', day: '2-digit', month: 'long', year: undefined })}</strong>`
                : 'Sem cafés marcados daqui para frente';

            return `
                <button class="busca-item" type="button" data-nome="${escaparHtml(nome)}">
                    <span class="busca-nome">${escaparHtml(nome)}</span>
                    <span class="busca-resumo">${resumo}</span>
                    <span class="busca-datas">${chips || '<span class="busca-data passada">sem grupos</span>'}</span>
                </button>
            `;
        }).join('');

    caixa.hidden = false;
    campo.setAttribute('aria-expanded', 'true');
}

export async function copiarTexto(texto) {
    try {
        await navigator.clipboard.writeText(texto);
        return true;
    } catch {
        // Navegadores sem permissão de área de transferência: usa o jeito antigo
        const area = document.createElement('textarea');
        area.value = texto;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand('copy');
        area.remove();
        return ok;
    }
}

/** Destaca, nos cartões, onde a pessoa aparece. Passe null para limpar. */
export function destacarPessoa(nome) {
    const area = porId('groups-display');
    area.classList.toggle('destacando', Boolean(nome));

    area.querySelectorAll('.cartao-grupo').forEach(cartao => {
        let encontrou = false;
        cartao.querySelectorAll('.membro').forEach(membro => {
            const igual = Boolean(nome) && membro.dataset.nome === nome;
            membro.classList.toggle('destacado', igual);
            encontrou ||= igual;
        });
        cartao.classList.toggle('destacado', encontrou);
    });
}

function vezes(quantidade) {
    return quantidade === 1 ? '1 vez' : `${quantidade} vezes`;
}

function gradeDeGrupos(semanas, { editavel }) {
    const { marcadas } = marcarRepeticoes(semanas);
    const hoje = dataParaISO(new Date());
    const proximaData = semanas.filter(temCafe).map(semana => semana.date).find(data => data >= hoje);

    const cartoes = semanas.flatMap((semana, indiceSemana) => {
        if (semana.groups.length === 0) return [cartaoDoGrupo({ semana, indiceSemana, grupo: [], indiceGrupo: 0, marcadas, hoje, proximaData, editavel: false })];
        return semana.groups.map((grupo, indiceGrupo) => cartaoDoGrupo({ semana, indiceSemana, grupo, indiceGrupo, marcadas, hoje, proximaData, editavel }));
    });

    return `<div class="grade-grupos">${cartoes.join('')}</div>`;
}

function cartaoDoGrupo({ semana, indiceSemana, indiceGrupo, marcadas, hoje, proximaData, editavel }) {
    const passado = semana.date < hoje;
    const proximo = semana.date === proximaData;
    // Feriado/folga: o card continua aparecendo, apagado, com o aviso por cima.
    const feriado = semana.semCafe || motivoSemCafe(semana.date, ausenciasAtuais);
    const classes = ['cartao-grupo', passado && 'passado', proximo && 'proximo', feriado && 'feriado'].filter(Boolean).join(' ');
    const marcadasDoGrupo = marcadas[indiceSemana]?.[indiceGrupo] || [];

    const membros = marcadasDoGrupo.map(({ nome, vez }) => {
        const ausente = estaAusente(nome, semana.date, ausenciasAtuais);
        return `
            <li class="membro${ausente ? ' ausente' : ''}" data-nome="${escaparHtml(nome)}"${ausente ? ` title="${escaparHtml(nome)} está ausente nessa data"` : ''}>
                <span class="membro-nome">${escaparHtml(nome)}</span>
                ${ausente ? '<span class="selo-ausente">ausente</span>' : ''}
                ${vez > 1 ? `<span class="selo-repeticao" title="${escaparHtml(nome)} já participou antes neste mês">${vez}ª vez</span>` : ''}
            </li>
        `;
    }).join('') || '<li class="membro membro-vazio"><span class="membro-nome">Sem café nesta sexta</span></li>';

    const tipo = feriado === 'Folga da equipe' ? 'Folga' : 'Feriado';
    const aviso = feriado ? `
        <div class="aviso-feriado">
            <span class="aviso-feriado-selo">${icone('calendario')} ${tipo}</span>
            <strong>${escaparHtml(tipo === 'Folga' ? 'Folga da equipe' : feriado)}</strong>
            ${marcadasDoGrupo.length ? '<span class="aviso-feriado-dica">Gere de novo para redistribuir</span>' : ''}
        </div>
    ` : '';

    return `
        <article class="${classes}">
            <header class="cartao-topo">
                <div class="cartao-data">
                    <span class="cartao-dia">${formatarData(semana.date, { year: undefined })}</span>
                    <span class="cartao-semana">${feriado ? 'Sexta-feira' : passado ? 'Já aconteceu' : 'Sexta-feira'}</span>
                </div>
                <div class="cartao-extras">
                    ${proximo ? '<span class="selo-proximo">Próximo</span>' : ''}
                    ${editavel && !feriado ? `
                        <button class="edit-group-btn" data-week="${indiceSemana}" data-group="${indiceGrupo}" data-date="${semana.date}" type="button" title="Trocar pessoa" aria-label="Trocar pessoa do grupo de ${formatarData(semana.date, { year: undefined })}">
                            ${icone('editar')}
                        </button>
                    ` : ''}
                </div>
            </header>
            <ul class="cartao-membros">${membros}</ul>
            ${aviso}
        </article>
    `;
}

export function abrirEdicaoDoGrupo({ data, membrosAtuais, pessoasDisponiveis, aoSalvar }) {
    document.querySelector('.edit-modal')?.remove();

    const modal = document.createElement('div');
    modal.className = 'edit-modal';
    modal.innerHTML = `
        <div class="modal-content" role="dialog" aria-modal="true" aria-labelledby="edit-modal-title">
            <div class="modal-header">
                <h3 id="edit-modal-title">Editar grupo - ${formatarData(data)}</h3>
                <button class="close-modal" data-modal-close type="button" aria-label="Fechar">${icone('fechar')}</button>
            </div>
            <div class="modal-body">
                <p class="edit-help">Remova uma pessoa e adicione outra. Ao salvar, elas trocarão de datas.</p>
                <div class="edit-sections">
                    <div class="current-members">
                        <h4>Membros do grupo</h4>
                        <ul id="current-members-list"></ul>
                    </div>
                    <div class="available-members">
                        <h4>Pessoas disponíveis</h4>
                        <ul id="available-members-list"></ul>
                    </div>
                </div>
            </div>
            <div class="modal-footer">
                <button class="cancel-btn" data-modal-close type="button">Cancelar</button>
                <button class="save-btn" data-save-group type="button">Salvar alterações</button>
            </div>
        </div>
    `;

    const membros = [...membrosAtuais];
    const disponiveis = [...pessoasDisponiveis];

    function atualizarListas() {
        modal.querySelector('#current-members-list').innerHTML = membros
            .map(membro => itemDeEdicao(membro, 'remove'))
            .join('');
        modal.querySelector('#available-members-list').innerHTML = disponiveis
            .map(membro => itemDeEdicao(membro, 'add'))
            .join('');
    }

    function fechar() {
        document.removeEventListener('keydown', aoPressionarTecla);
        modal.remove();
    }

    function aoPressionarTecla(evento) {
        // Um diálogo de confirmação aberto por cima tem prioridade no Esc.
        if (evento.key === 'Escape' && !document.querySelector('.dialogo-confirmacao')) fechar();
    }

    modal.addEventListener('click', evento => {
        if (evento.target === modal || evento.target.closest('[data-modal-close]')) {
            fechar();
            return;
        }

        const botaoMembro = evento.target.closest('[data-member-action]');
        if (botaoMembro) {
            moverMembro({
                membro: botaoMembro.dataset.member,
                acao: botaoMembro.dataset.memberAction,
                membros,
                disponiveis
            });
            atualizarListas();
            return;
        }

        if (evento.target.closest('[data-save-group]')) {
            if (membros.length === 0) {
                mostrarAviso('O grupo precisa ter pelo menos uma pessoa.', 'erro');
                return;
            }

            if (aoSalvar([...membros]) !== false) fechar();
        }
    });

    atualizarListas();
    document.addEventListener('keydown', aoPressionarTecla);
    document.body.appendChild(modal);
}

export function abrirVisualizacaoCompacta({ semanas, mes }) {
    porId('compact-month').textContent = nomeDoMes(mes);
    mostrarGruposCompactos(porId('compact-groups-display'), semanas);
    porId('compact-view-modal').classList.add('show');
    document.body.style.overflow = 'hidden';
}

export function fecharVisualizacaoCompacta() {
    porId('compact-view-modal').classList.remove('show');
    document.body.style.overflow = 'auto';
}

export function mostrarAvisoDeRevisao(mensagem) {
    porId('resumo-mes').textContent = '';
    porId('rodape-grupos').innerHTML = '';
    porId('groups-display').innerHTML = `
        <div class="empty-state">
            <h3>Grupos precisam ser revisados</h3>
            <p>${escaparHtml(mensagem)}</p>
        </div>
    `;
}

export function limparGrupos() {
    porId('resumo-mes').textContent = '';
    porId('rodape-grupos').innerHTML = '';
    porId('groups-display').innerHTML = `
        <div class="empty-state">
            <h3>Nenhum grupo gerado ainda</h3>
            <p>Clique em "Gerar grupos" para criar os grupos deste mês.</p>
        </div>
    `;
}

/**
 * Mostra uma mensagem curta no canto da tela, no lugar do alert() do navegador.
 * tipo: 'info' | 'sucesso' | 'erro'
 */
export function mostrarAviso(mensagem, tipo = 'info', { acao } = {}) {
    let area = porId('area-de-avisos');
    if (!area) {
        area = document.createElement('div');
        area.id = 'area-de-avisos';
        area.className = 'area-de-avisos';
        area.setAttribute('role', 'status');
        area.setAttribute('aria-live', 'polite');
        document.body.appendChild(area);
    }

    const aviso = document.createElement('div');
    aviso.className = `aviso aviso-${tipo}`;
    aviso.innerHTML = `
        <span class="aviso-icone">${icone(tipo === 'sucesso' ? 'confirmado' : 'alerta')}</span>
        <span class="aviso-texto">${escaparHtml(mensagem)}</span>
        ${acao ? `<button class="aviso-acao" type="button">${icone('desfazer')} ${escaparHtml(acao.rotulo)}</button>` : ''}
        <button class="aviso-fechar" type="button" aria-label="Fechar aviso">${icone('fechar')}</button>
    `;

    const remover = () => {
        aviso.classList.add('saindo');
        setTimeout(() => aviso.remove(), 200);
    };

    aviso.querySelector('.aviso-fechar').addEventListener('click', remover);
    aviso.querySelector('.aviso-acao')?.addEventListener('click', () => {
        remover();
        acao.aoClicar();
    });
    setTimeout(remover, acao ? 8000 : tipo === 'erro' ? 6000 : 3500);
    area.appendChild(aviso);
}

/**
 * Pergunta de sim/não na própria página, no lugar do confirm() do navegador.
 * Resolve com true quando a pessoa confirma.
 */
export function confirmar({ titulo, mensagem, textoConfirmar = 'Confirmar', perigoso = false }) {
    return new Promise(resolve => {
        const dialogo = document.createElement('div');
        dialogo.className = 'edit-modal dialogo-confirmacao';
        dialogo.innerHTML = `
            <div class="modal-content dialogo-conteudo" role="alertdialog" aria-modal="true" aria-labelledby="dialogo-titulo" aria-describedby="dialogo-mensagem">
                <div class="modal-header">
                    <h3 id="dialogo-titulo">${escaparHtml(titulo)}</h3>
                </div>
                <div class="modal-body">
                    <p id="dialogo-mensagem" class="dialogo-mensagem">${escaparHtml(mensagem)}</p>
                </div>
                <div class="modal-footer">
                    <button class="cancel-btn" data-resposta="nao" type="button">Cancelar</button>
                    <button class="save-btn ${perigoso ? 'btn-perigo' : ''}" data-resposta="sim" type="button">${escaparHtml(textoConfirmar)}</button>
                </div>
            </div>
        `;

        function responder(resposta) {
            document.removeEventListener('keydown', aoPressionarTecla, true);
            dialogo.remove();
            resolve(resposta);
        }

        function aoPressionarTecla(evento) {
            if (evento.key === 'Escape') {
                evento.stopPropagation();
                responder(false);
            }
        }

        dialogo.addEventListener('click', evento => {
            if (evento.target === dialogo) {
                responder(false);
                return;
            }

            const botao = evento.target.closest('[data-resposta]');
            if (botao) responder(botao.dataset.resposta === 'sim');
        });

        document.addEventListener('keydown', aoPressionarTecla, true);
        document.body.appendChild(dialogo);
        dialogo.querySelector('[data-resposta="sim"]').focus();
    });
}

export function obterHistoricoAnterior(mesesSalvos, mesDeReferencia) {
    return Object.values(mesesSalvos)
        .filter(dados => (
            dados
            && typeof dados.month === 'string'
            && dados.month < mesDeReferencia
            && Array.isArray(dados.weekGroups)
            && dados.weekGroups.length > 0
        ))
        .sort((a, b) => {
            const diferencaMes = b.month.localeCompare(a.month);
            return diferencaMes || String(b.generatedAt || '').localeCompare(String(a.generatedAt || ''));
        });
}

export function abrirHistorico({ historico, aoVisualizar }) {
    const modal = porId('history-modal');
    const lista = porId('history-list');

    lista.innerHTML = historico.length === 0
        ? `
            <div class="history-empty">
                <h3>Nenhum grupo anterior encontrado</h3>
                <p>Os meses gerados aparecerão aqui automaticamente.</p>
            </div>
        `
        : historico.map((registro, indice) => `
            <article class="history-item">
                <div class="history-item-info">
                    <h3>${escaparHtml(nomeDoMes(registro.month))}</h3>
                    <p>Tamanho base: ${escaparHtml(registro.groupSize || '-')} pessoas</p>
                    <small>${formatarDataDeGeracao(registro.generatedAt)}</small>
                </div>
                <button class="history-view-button" data-history-index="${indice}" type="button">
                    ${icone('olho')} Ver grupos
                </button>
            </article>
        `).join('');

    lista.onclick = evento => {
        const botao = evento.target.closest('[data-history-index]');
        if (!botao) return;

        const registro = historico[Number(botao.dataset.historyIndex)];
        if (registro) aoVisualizar(registro);
    };

    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
}

export function fecharHistorico() {
    porId('history-modal').classList.remove('show');
    document.body.style.overflow = 'auto';
}

function mostrarGruposCompactos(elemento, semanas) {
    elemento.innerHTML = gradeDeGrupos(semanas, { editavel: false });
}

function itemDeEdicao(membro, acao) {
    const adicionar = acao === 'add';
    return `
        <li>
            <span>${escaparHtml(membro)}</span>
            <button
                class="${adicionar ? 'add-btn' : 'remove-btn'}"
                data-member-action="${acao}"
                data-member="${escaparHtml(membro)}"
                aria-label="${adicionar ? 'Adicionar' : 'Remover'} ${escaparHtml(membro)}"
                type="button"
            >
                ${icone(adicionar ? 'mais' : 'fechar')}
            </button>
        </li>
    `;
}

function moverMembro({ membro, acao, membros, disponiveis }) {
    const origem = acao === 'add' ? disponiveis : membros;
    const destino = acao === 'add' ? membros : disponiveis;
    const indice = origem.indexOf(membro);
    if (indice === -1) return;

    origem.splice(indice, 1);
    destino.push(membro);
}

function formatarDataDeGeracao(dataISO) {
    if (!dataISO) return 'Data de geração não informada';
    const data = new Date(dataISO);
    return Number.isNaN(data.getTime())
        ? 'Data de geração não informada'
        : `Gerado em ${data.toLocaleDateString('pt-BR')}`;
}

function escaparHtml(valor) {
    return String(valor)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

function porId(id) {
    return document.getElementById(id);
}

/**
 * Janela de férias, ausências e folgas da equipe.
 * aoAdicionar({ nome, inicio, fim }) e aoRemover(id) devolvem a lista atualizada.
 */
export function abrirAusencias({ pessoas, ausencias, aoAdicionar, aoRemover }) {
    document.querySelector('.modal-ausencias')?.remove();
    let lista = ausencias;
    const hoje = dataParaISO(new Date());

    const modal = document.createElement('div');
    modal.className = 'edit-modal modal-ausencias';
    modal.innerHTML = `
        <div class="modal-content" role="dialog" aria-modal="true" aria-labelledby="titulo-ausencias">
            <div class="modal-header">
                <h3 id="titulo-ausencias">Ausências e folgas</h3>
                <button class="close-modal" data-fechar type="button" aria-label="Fechar">${icone('fechar')}</button>
            </div>
            <div class="modal-body">
                <p class="edit-help">Quem estiver ausente não entra no sorteio nessas datas. Uma folga da equipe deixa a sexta sem café, como um feriado. Feriados nacionais já são considerados.</p>
                <form class="form-ausencia">
                    <label>Quem
                        <select name="nome" required>
                            <option value="${TODA_A_EQUIPE}">Toda a equipe (folga)</option>
                            ${pessoas.map(pessoa => `<option value="${escaparHtml(pessoa)}">${escaparHtml(pessoa)}</option>`).join('')}
                        </select>
                    </label>
                    <label>De <input type="date" name="inicio" value="${hoje}" required></label>
                    <label>Até <input type="date" name="fim" value="${hoje}" required></label>
                    <button class="save-btn" type="submit">Adicionar</button>
                </form>
                <ul class="lista-ausencias"></ul>
            </div>
        </div>
    `;

    function desenhar() {
        const ordenadas = [...lista].sort((a, b) => a.inicio.localeCompare(b.inicio));
        modal.querySelector('.lista-ausencias').innerHTML = ordenadas.length
            ? ordenadas.map(ausencia => {
                const periodo = ausencia.inicio === ausencia.fim
                    ? formatarData(ausencia.inicio)
                    : `${formatarData(ausencia.inicio)} a ${formatarData(ausencia.fim)}`;
                const passada = ausencia.fim < hoje;
                return `
                    <li class="item-ausencia${passada ? ' passada' : ''}">
                        <span class="item-ausencia-nome">${ausencia.nome === TODA_A_EQUIPE ? 'Folga da equipe' : escaparHtml(ausencia.nome)}</span>
                        <span class="item-ausencia-periodo">${periodo}</span>
                        <button class="btn-remove" data-remover="${escaparHtml(ausencia.id)}" type="button" aria-label="Remover">${icone('lixeira')}</button>
                    </li>
                `;
            }).join('')
            : '<li class="ausencias-vazio">Nenhuma ausência cadastrada.</li>';
    }

    function fechar() {
        document.removeEventListener('keydown', aoPressionarTecla);
        modal.remove();
    }

    function aoPressionarTecla(evento) {
        if (evento.key === 'Escape' && !document.querySelector('.dialogo-confirmacao')) fechar();
    }

    modal.querySelector('.form-ausencia').addEventListener('submit', evento => {
        evento.preventDefault();
        const dados = new FormData(evento.currentTarget);
        let inicio = dados.get('inicio');
        let fim = dados.get('fim');
        if (fim < inicio) [inicio, fim] = [fim, inicio];
        lista = aoAdicionar({ nome: dados.get('nome'), inicio, fim });
        desenhar();
    });

    modal.addEventListener('click', evento => {
        if (evento.target === modal || evento.target.closest('[data-fechar]')) fechar();
        const remover = evento.target.closest('[data-remover]');
        if (remover) {
            lista = aoRemover(remover.dataset.remover);
            desenhar();
        }
    });

    modal.querySelector('[name="inicio"]').addEventListener('change', evento => {
        const fim = modal.querySelector('[name="fim"]');
        if (fim.value < evento.target.value) fim.value = evento.target.value;
    });

    document.addEventListener('keydown', aoPressionarTecla);
    desenhar();
    document.body.appendChild(modal);
    modal.querySelector('select').focus();
}
