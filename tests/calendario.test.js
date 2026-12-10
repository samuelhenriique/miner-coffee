import test from 'node:test';
import assert from 'node:assert/strict';

import { TODA_A_EQUIPE, estaAusente, feriadosNacionais, motivoSemCafe } from '../src/calendario.js';
import { gerarGruposDoMes, trocarIntegrante } from '../src/grupos.js';

const PESSOAS = Array.from({ length: 11 }, (_, indice) => `Pessoa ${indice + 1}`);

test('conhece os feriados fixos e moveis', () => {
    const feriados2026 = feriadosNacionais(2026);
    assert.equal(feriados2026['2026-12-25'], 'Natal');
    assert.equal(feriados2026['2026-04-03'], 'Sexta-feira Santa');
    assert.equal(feriados2026['2026-06-04'], 'Corpus Christi');
    assert.equal(feriadosNacionais(2027)['2027-03-26'], 'Sexta-feira Santa');
    assert.equal(motivoSemCafe('2027-01-01'), 'Confraternização Universal');
    assert.equal(motivoSemCafe('2026-12-18'), null);
});

test('folgas da equipe e ausencias por periodo', () => {
    const ausencias = [
        { id: '1', nome: TODA_A_EQUIPE, inicio: '2026-12-18', fim: '2026-12-18' },
        { id: '2', nome: 'Ana', inicio: '2026-12-01', fim: '2026-12-15' }
    ];
    assert.equal(motivoSemCafe('2026-12-18', ausencias), 'Folga da equipe');
    assert.ok(estaAusente('Ana', '2026-12-11', ausencias));
    assert.ok(!estaAusente('Ana', '2026-12-16', ausencias));
});

test('nao marca cafe em feriado e redistribui as pessoas', () => {
    const semanas = gerarGruposDoMes({ mes: '2026-12', pessoas: PESSOAS, tamanhoGrupo: 3, mesesSalvos: {} });
    const natal = semanas.find(semana => semana.date === '2026-12-25');

    assert.equal(natal.semCafe, 'Natal');
    assert.deepEqual(natal.groups, []);
    assert.equal(new Set(semanas.flatMap(semana => semana.groups.flat())).size, PESSOAS.length);
});

test('respeita ausencias no sorteio e na troca', () => {
    const ausencias = [{ id: '1', nome: 'Pessoa 1', inicio: '2026-12-01', fim: '2026-12-12' }];
    const semanas = gerarGruposDoMes({ mes: '2026-12', pessoas: PESSOAS, tamanhoGrupo: 3, mesesSalvos: {}, ausencias });

    semanas.filter(semana => semana.date <= '2026-12-12').forEach(semana => {
        assert.ok(!semana.groups.flat().includes('Pessoa 1'));
    });

    const indice = semanas.findIndex(semana => semana.date === '2026-12-04');
    const grupo = semanas[indice].groups[0];
    assert.throws(() => trocarIntegrante({
        semanas, indiceSemana: indice, indiceGrupo: 0,
        novosMembros: ['Pessoa 1', ...grupo.slice(1)], ausencias
    }), /ausente/);
});

test('evita repetir duplas que tomaram cafe juntas recentemente', () => {
    const pessoas = ['A', 'B', 'C', 'D', 'E', 'F'];
    const mesesSalvos = {
        '2026-11': { weekGroups: [
            { date: '2026-11-06', groups: [['A', 'B']] },
            { date: '2026-11-13', groups: [['C', 'D']] },
            { date: '2026-11-20', groups: [['E', 'F']] }
        ] }
    };

    for (let rodada = 0; rodada < 20; rodada += 1) {
        const semanas = gerarGruposDoMes({ mes: '2027-02', pessoas, tamanhoGrupo: 2, mesesSalvos });
        semanas.slice(0, 3).forEach(semana => {
            const dupla = semana.groups[0].slice().sort().join('');
            assert.ok(!['AB', 'CD', 'EF'].includes(dupla), dupla);
        });
    }
});
