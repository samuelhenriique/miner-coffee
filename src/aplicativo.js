import { baixarBannerDoMes } from './banner.js';
import { baixarBackup, carregarEstado, lerBackup, registrarBackup, salvarEstado, situacaoDoBackup } from './dados.js';
import { estaAusente } from './calendario.js';
import { dataParaISO, nomeDoMes, obterSextasDoMes } from './datas.js';
import {
    criarChaveDoMes,
    datasDaPessoa,
    gerarGruposDoMes,
    proximoCafe,
    textoDosGrupos,
    trocarIntegrante
} from './grupos.js';
import { preencherIcones } from './icones.js';
import {
    abrirAusencias,
    abrirEdicaoDoGrupo,
    abrirHistorico,
    abrirVisualizacaoCompacta,
    confirmar,
    copiarTexto,
    definirAusencias,
    definirProximoCafe,
    fecharHistorico,
    fecharVisualizacaoCompacta,
    iniciarContador,
    limparGrupos,
    mostrarAviso,
    mostrarAvisoDeRevisao,
    mostrarGrupos,
    destacarPessoa,
    mostrarParticipantes,
    mostrarResultadosDaBusca,
    mostrarSituacaoDoBackup,
    obterHistoricoAnterior,
    ordenarParticipantes,
    participanteExiste
} from './interface.js';

class AplicativoLanchinho {
    constructor() {
        this.tamanhoGrupo = 3;
        this.mesAtual = mesAtualISO();
        this.pessoas = [];
        this.semanasAtuais = [];
        this.estado = carregarEstado();
        this.iniciar();
    }

    iniciar() {
        this.pessoas = [...this.estado.people];
        definirAusencias(this.estado.absences);
        preencherIcones();
        iniciarContador();
        this.configurarEventos();
        this.atualizarParticipantes();
        this.atualizarQuantidadeDeParticipantes();
        this.atualizarMes(this.mesAtual);
        this.atualizarTopo();
    }

    configurarEventos() {
        document.querySelectorAll('.size-btn').forEach(botao => {
            botao.addEventListener('click', evento => {
                this.selecionarTamanho(Number(evento.currentTarget.dataset.size));
            });
        });

        porId('generate-groups').addEventListener('click', () => this.gerarGrupos());
        porId('view-groups').addEventListener('click', () => this.visualizarGrupos());
        porId('view-history').addEventListener('click', () => this.visualizarHistorico());
        porId('download-banner').addEventListener('click', () => this.baixarBanner());
        porId('export-data').addEventListener('click', () => this.exportarDados());
        porId('import-data').addEventListener('click', () => porId('import-file').click());
        porId('import-file').addEventListener('change', evento => this.importarDados(evento));
        porId('close-compact-view').addEventListener('click', fecharVisualizacaoCompacta);
        porId('close-history').addEventListener('click', fecharHistorico);

        porId('compact-view-modal').addEventListener('click', evento => {
            if (evento.target.id === 'compact-view-modal') fecharVisualizacaoCompacta();
        });

        porId('history-modal').addEventListener('click', evento => {
            if (evento.target.id === 'history-modal') fecharHistorico();
        });

        document.addEventListener('keydown', evento => {
            if (evento.key === 'Escape') {
                fecharVisualizacaoCompacta();
                fecharHistorico();
            }
        });

        document.querySelectorAll('.aba').forEach(aba => {
            aba.addEventListener('click', () => this.mostrarAba(aba.dataset.aba));
        });

        porId('alternar-tema').addEventListener('click', () => {
            const escuro = document.documentElement.dataset.tema !== 'escuro';
            if (escuro) document.documentElement.dataset.tema = 'escuro';
            else delete document.documentElement.dataset.tema;
            localStorage.setItem('lanchinho-tema', escuro ? 'escuro' : 'claro');
        });
        porId('abrir-ausencias').addEventListener('click', () => this.abrirAusencias());
        porId('ir-para-hoje').addEventListener('click', () => this.atualizarMes(mesAtualISO()));
        porId('status-backup').addEventListener('click', () => this.exportarDados());
        porId('copiar-lista').addEventListener('click', () => this.copiarLista());

        porId('contador-mini').addEventListener('click', evento => {
            const mes = evento.currentTarget.dataset.mes;
            if (mes && mes !== this.mesAtual) this.atualizarMes(mes);
            this.mostrarAba('grupos');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        const campoDeBusca = porId('busca-pessoa');
        campoDeBusca.addEventListener('input', () => this.buscarPessoa(campoDeBusca.value));
        campoDeBusca.addEventListener('focus', () => this.buscarPessoa(campoDeBusca.value));
        campoDeBusca.addEventListener('keydown', evento => {
            if (evento.key === 'Escape') {
                evento.stopPropagation();
                campoDeBusca.value = '';
                this.buscarPessoa('');
                campoDeBusca.blur();
            }
            if (evento.key === 'Enter') {
                porId('busca-resultados').querySelector('.busca-item')?.click();
            }
        });

        porId('busca-resultados').addEventListener('click', evento => {
            const item = evento.target.closest('.busca-item');
            if (item) this.irParaPessoa(item.dataset.nome);
        });

        document.addEventListener('click', evento => {
            if (!evento.target.closest('.busca')) mostrarResultadosDaBusca([], '');
        });

        porId('prev-month').addEventListener('click', () => this.mudarMes(-1));
        porId('next-month').addEventListener('click', () => this.mudarMes(1));
        porId('month-year').addEventListener('change', evento => {
            if (evento.target.value) this.atualizarMes(evento.target.value);
        });
        porId('month-display').addEventListener('click', () => porId('month-year').showPicker?.());

        porId('add-person-form').addEventListener('submit', evento => {
            evento.preventDefault();
            const campoNome = porId('person-name');
            const nome = campoNome.value.trim();
            if (!nome) return;

            if (this.adicionarPessoa(nome)) campoNome.value = '';
        });

        porId('people-list').addEventListener('mouseover', evento => {
            const item = evento.target.closest('.participant-item');
            if (item) destacarPessoa(item.dataset.nome);
        });
        porId('people-list').addEventListener('mouseleave', () => destacarPessoa(null));

        porId('people-list').addEventListener('click', evento => {
            const botao = evento.target.closest('.btn-remove');
            if (botao) this.removerPessoa(botao.dataset.name);
        });

        porId('groups-display').addEventListener('click', evento => {
            const botao = evento.target.closest('.edit-group-btn');
            if (!botao) return;

            this.editarGrupo(
                Number(botao.dataset.week),
                Number(botao.dataset.group),
                botao.dataset.date
            );
        });
    }

    atualizarMes(novoMes) {
        this.mesAtual = novoMes;
        porId('month-year').value = novoMes;
        porId('month-display').textContent = nomeDoMes(novoMes);

        const [ano, mes] = novoMes.split('-').map(Number);
        const totalSextas = obterSextasDoMes(ano, mes).length;
        porId('sextas-count').textContent = `${totalSextas} sextas-feiras`;

        porId('ir-para-hoje').hidden = novoMes === mesAtualISO();
        this.carregarGruposDoMes();
    }

    mudarMes(direcao) {
        const [ano, mes] = this.mesAtual.split('-').map(Number);
        const novaData = new Date(ano, mes - 1 + direcao, 1);
        const novoMes = `${novaData.getFullYear()}-${String(novaData.getMonth() + 1).padStart(2, '0')}`;
        this.atualizarMes(novoMes);
    }

    selecionarTamanho(tamanho) {
        if (!Number.isInteger(tamanho)) return;

        document.querySelectorAll('.size-btn').forEach(botao => {
            botao.classList.toggle('selected', Number(botao.dataset.size) === tamanho);
        });

        this.tamanhoGrupo = tamanho;
        porId('group-size-display').textContent = tamanho;
        this.atualizarBotaoGerar();
    }

    adicionarPessoa(nome) {
        if (participanteExiste(this.pessoas, nome)) {
            mostrarAviso('Essa pessoa já está na lista.', 'erro');
            return false;
        }

        this.pessoas = ordenarParticipantes([...this.pessoas, nome]);
        this.salvar();
        this.atualizarParticipantes();
        this.atualizarQuantidadeDeParticipantes();
        mostrarAvisoDeRevisao('A lista de participantes mudou. Gere novamente os grupos dos meses futuros que ainda não foram publicados.');
        return true;
    }

    async removerPessoa(nome) {
        const confirmado = await confirmar({
            titulo: 'Remover participante',
            mensagem: `Remover ${nome} da lista de participantes ativos? O histórico já salvo será mantido.`,
            textoConfirmar: 'Remover',
            perigoso: true
        });
        if (!confirmado) return;

        this.pessoas = this.pessoas.filter(pessoa => pessoa !== nome);
        this.salvar();
        this.atualizarParticipantes();
        this.atualizarQuantidadeDeParticipantes();
        mostrarAvisoDeRevisao('Participante removido dos próximos sorteios. O histórico anterior continua guardado.');
    }

    carregarGruposDoMes() {
        const mesSalvo = this.estado.months[this.chaveAtual()];
        if (mesSalvo?.weekGroups?.length) {
            this.semanasAtuais = mesSalvo.weekGroups;
            if (mesSalvo.groupSize) this.selecionarTamanho(Number(mesSalvo.groupSize));
            mostrarGrupos(this.semanasAtuais);
            this.atualizarParticipantes();
            return;
        }

        this.semanasAtuais = [];
        limparGrupos();
        this.atualizarParticipantes();
    }

    async gerarGrupos() {
        if (this.pessoas.length < this.tamanhoGrupo) {
            mostrarAviso('Adicione participantes suficientes para formar um grupo.', 'erro');
            return;
        }

        if (this.estado.months[this.chaveAtual()]?.weekGroups?.length) {
            const confirmado = await confirmar({
                titulo: 'Gerar grupos novamente',
                mensagem: `${nomeDoMes(this.mesAtual)} já tem grupos. Gerar de novo vai substituir os grupos atuais, inclusive as trocas feitas.`,
                textoConfirmar: 'Substituir grupos',
                perigoso: true
            });
            if (!confirmado) return;
        }

        const antes = this.fotografarMes();
        this.semanasAtuais = gerarGruposDoMes({
            mes: this.mesAtual,
            pessoas: this.pessoas,
            tamanhoGrupo: this.tamanhoGrupo,
            mesesSalvos: this.estado.months,
            ausencias: this.estado.absences
        });

        this.estado.months[this.chaveAtual()] = {
            month: this.mesAtual,
            groupSize: this.tamanhoGrupo,
            formation: 'multiple',
            generatedAt: new Date().toISOString(),
            weekGroups: this.semanasAtuais
        };

        this.salvar();
        mostrarGrupos(this.semanasAtuais);
        this.atualizarParticipantes();
        mostrarAviso(`Grupos de ${nomeDoMes(this.mesAtual)} gerados.`, 'sucesso', {
            acao: { rotulo: 'Desfazer', aoClicar: () => this.restaurarMes(antes) }
        });
    }

    editarGrupo(indiceSemana, indiceGrupo, data) {
        const grupo = this.semanasAtuais[indiceSemana]?.groups[indiceGrupo];
        if (!grupo) return;

        abrirEdicaoDoGrupo({
            data,
            membrosAtuais: grupo,
            pessoasDisponiveis: this.pessoas.filter(pessoa => !grupo.includes(pessoa) && !estaAusente(pessoa, data, this.estado.absences)),
            aoSalvar: novosMembros => this.salvarTroca(indiceSemana, indiceGrupo, novosMembros)
        });
    }

    salvarTroca(indiceSemana, indiceGrupo, novosMembros) {
        const antes = this.fotografarMes();
        try {
            this.semanasAtuais = trocarIntegrante({
                semanas: this.semanasAtuais,
                indiceSemana,
                indiceGrupo,
                novosMembros,
                ausencias: this.estado.absences
            });
        } catch (erro) {
            mostrarAviso(erro.message || 'Não foi possível trocar os integrantes.', 'erro');
            return false;
        }

        this.estado.months[this.chaveAtual()].weekGroups = this.semanasAtuais;
        this.salvar();
        mostrarGrupos(this.semanasAtuais);
        this.atualizarParticipantes();
        if (antes.dados && JSON.stringify(antes.dados.weekGroups) !== JSON.stringify(this.semanasAtuais)) {
            mostrarAviso('Troca salva.', 'sucesso', { acao: { rotulo: 'Desfazer', aoClicar: () => this.restaurarMes(antes) } });
        }
        return true;
    }

    visualizarGrupos() {
        if (!this.semanasAtuais.length) {
            mostrarAviso('Nenhum grupo foi gerado ainda. Gere os grupos primeiro.', 'erro');
            return;
        }

        abrirVisualizacaoCompacta({ semanas: this.semanasAtuais, mes: this.mesAtual });
    }

    visualizarHistorico() {
        abrirHistorico({
            historico: obterHistoricoAnterior(this.estado.months, mesAtualISO()),
            aoVisualizar: registro => {
                fecharHistorico();
                abrirVisualizacaoCompacta({ semanas: registro.weekGroups, mes: registro.month });
            }
        });
    }

    baixarBanner() {
        if (!this.semanasAtuais.length) {
            mostrarAviso('Gere os grupos antes de baixar o banner.', 'erro');
            return;
        }

        baixarBannerDoMes({ semanas: this.semanasAtuais, mes: this.mesAtual, ausencias: this.estado.absences });
    }

    exportarDados() {
        this.salvar();
        baixarBackup(this.estado);
        this.estado = registrarBackup(this.estado);
        this.atualizarTopo();
        mostrarAviso('Backup exportado.', 'sucesso');
    }

    async copiarLista() {
        if (!this.semanasAtuais.length) {
            mostrarAviso('Gere os grupos antes de copiar a lista.', 'erro');
            return;
        }

        const copiou = await copiarTexto(textoDosGrupos(this.semanasAtuais, nomeDoMes(this.mesAtual)));
        mostrarAviso(copiou ? 'Lista copiada. É só colar na conversa.' : 'Não foi possível copiar a lista.', copiou ? 'sucesso' : 'erro');
    }

    buscarPessoa(termo) {
        const texto = termo.trim().toLocaleLowerCase('pt-BR');
        if (!texto) {
            mostrarResultadosDaBusca([], '');
            destacarPessoa(null);
            return;
        }

        const encontrados = this.pessoas
            .filter(pessoa => pessoa.toLocaleLowerCase('pt-BR').includes(texto))
            .sort((a, b) => Number(!a.toLocaleLowerCase('pt-BR').startsWith(texto)) - Number(!b.toLocaleLowerCase('pt-BR').startsWith(texto)))
            .slice(0, 5)
            .map(nome => ({ nome, datas: datasDaPessoa(this.estado.months, nome) }));

        mostrarResultadosDaBusca(encontrados, termo.trim());
        destacarPessoa(encontrados.length === 1 ? encontrados[0].nome : null);
    }

    irParaPessoa(nome) {
        const hoje = dataParaISO(new Date());
        const datas = datasDaPessoa(this.estado.months, nome);
        const alvo = datas.find(data => data >= hoje) || datas[datas.length - 1];

        if (alvo && alvo.slice(0, 7) !== this.mesAtual) this.atualizarMes(alvo.slice(0, 7));
        this.mostrarAba('grupos');
        porId('busca-pessoa').value = nome;
        mostrarResultadosDaBusca([], '');
        destacarPessoa(nome);
    }

    atualizarTopo() {
        mostrarSituacaoDoBackup(situacaoDoBackup(this.estado));
        definirProximoCafe(proximoCafe(this.estado.months, dataParaISO(new Date()), this.estado.absences));
    }

    /** Cópia do mês atual, para o "Desfazer". */
    fotografarMes() {
        const dados = this.estado.months[this.chaveAtual()];
        return { mes: this.mesAtual, dados: dados ? JSON.parse(JSON.stringify(dados)) : null };
    }

    restaurarMes({ mes, dados }) {
        if (dados) this.estado.months[mes] = dados;
        else delete this.estado.months[mes];
        this.salvar();
        if (mes === this.mesAtual) this.carregarGruposDoMes();
        else this.atualizarMes(mes);
        mostrarAviso('Alteração desfeita.', 'info');
    }

    abrirAusencias() {
        const aplicar = () => {
            definirAusencias(this.estado.absences);
            this.salvar();
            this.carregarGruposDoMes();
            return this.estado.absences;
        };

        abrirAusencias({
            pessoas: this.pessoas,
            ausencias: this.estado.absences,
            aoAdicionar: ausencia => {
                this.estado.absences = [...this.estado.absences, { id: String(Date.now()), ...ausencia }];
                return aplicar();
            },
            aoRemover: id => {
                this.estado.absences = this.estado.absences.filter(ausencia => ausencia.id !== id);
                return aplicar();
            }
        });
    }

    async importarDados(evento) {
        const arquivo = evento.target.files?.[0];
        if (!arquivo) return;

        try {
            const dados = await lerBackup(arquivo);
            const confirmado = await confirmar({
                titulo: 'Importar backup',
                mensagem: 'Importar este backup? Ele vai substituir os dados deste navegador.',
                textoConfirmar: 'Importar',
                perigoso: true
            });
            if (!confirmado) return;

            this.estado = {
                ...this.estado,
                people: dados.people,
                months: dados.months,
                absences: Array.isArray(dados.absences) ? dados.absences : []
            };
            this.pessoas = [...this.estado.people];
            definirAusencias(this.estado.absences);
            this.salvar();
            this.estado = registrarBackup(this.estado);
            this.atualizarTopo();
            this.atualizarParticipantes();
            this.atualizarQuantidadeDeParticipantes();
            this.carregarGruposDoMes();
            mostrarAviso('Backup importado com sucesso.', 'sucesso');
        } catch (erro) {
            mostrarAviso(erro.message || 'Não foi possível importar o backup.', 'erro');
        } finally {
            evento.target.value = '';
        }
    }

    atualizarParticipantes() {
        const contagemMes = {};
        this.semanasAtuais.forEach(semana => semana.groups.flat().forEach(nome => {
            contagemMes[nome] = (contagemMes[nome] || 0) + 1;
        }));

        const [ano, mes] = this.mesAtual.split('-').map(Number);
        const inicio = new Date(ano, mes - 4, 1);
        const mesInicial = `${inicio.getFullYear()}-${String(inicio.getMonth() + 1).padStart(2, '0')}`;
        const contagemRecente = {};
        Object.values(this.estado.months)
            .filter(dados => dados?.month >= mesInicial && dados.month < this.mesAtual)
            .forEach(dados => (dados.weekGroups || []).forEach(semana => semana.groups.flat().forEach(nome => {
                contagemRecente[nome] = (contagemRecente[nome] || 0) + 1;
            })));

        mostrarParticipantes(this.pessoas, { contagemMes, contagemRecente });
    }

    mostrarAba(nome) {
        document.body.dataset.aba = nome;
        document.querySelectorAll('.aba').forEach(aba => {
            aba.setAttribute('aria-selected', String(aba.dataset.aba === nome));
        });
        window.scrollTo({ top: 0 });
    }

    atualizarQuantidadeDeParticipantes() {
        porId('participants-count').textContent = `${this.pessoas.length} ativos`;
        porId('aba-contador').textContent = this.pessoas.length;
        this.atualizarBotaoGerar();
    }

    atualizarBotaoGerar() {
        porId('generate-groups').disabled = this.pessoas.length < this.tamanhoGrupo;
    }

    chaveAtual() {
        return criarChaveDoMes(this.mesAtual);
    }

    salvar() {
        this.estado = salvarEstado({ ...this.estado, people: [...this.pessoas] });
        this.atualizarTopo();
    }
}

function mesAtualISO() {
    const hoje = new Date();
    return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
}

function porId(id) {
    return document.getElementById(id);
}

document.addEventListener('DOMContentLoaded', () => {
    const aplicativo = new AplicativoLanchinho();
    window.modernLanchinho = aplicativo;
});
