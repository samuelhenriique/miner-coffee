import test from 'node:test';
import assert from 'node:assert/strict';

import { migrarMeses } from '../src/dados.js';
import { gerarGruposDoMes } from '../src/grupos.js';

const PESSOAS = ['Ana', 'Bruno', 'Carla', 'Diego', 'Eva', 'Fabio'];

function mesDeAgosto(grupos, generatedAt, groupSize = 3) {
    return {
        month: '2026-08',
        groupSize,
        generatedAt,
        weekGroups: grupos.map((grupo, indice) => ({
            date: `2026-08-${String(7 + indice * 7).padStart(2, '0')}`,
            groups: [grupo]
        }))
    };
}

test('migra chaves antigas "mes|tamanho" para uma chave por mes', () => {
    const meses = migrarMeses({
        '2026-08|3': mesDeAgosto([['Ana']], '2026-08-01T10:00:00.000Z', 3),
        '2026-08|4': mesDeAgosto([['Bruno']], '2026-08-02T10:00:00.000Z', 4),
        '2026-09|3': { ...mesDeAgosto([['Carla']], '2026-09-01T10:00:00.000Z'), month: '2026-09' }
    });

    assert.deepEqual(Object.keys(meses).sort(), ['2026-08', '2026-09']);
    assert.equal(meses['2026-08'].groupSize, 4, 'mantem a versao gerada por ultimo');
});

test('migracao ignora registros invalidos e aceita dados ja migrados', () => {
    const jaMigrado = { '2026-08': mesDeAgosto([['Ana']], '2026-08-01T10:00:00.000Z') };

    assert.deepEqual(migrarMeses(jaMigrado), jaMigrado);
    assert.deepEqual(migrarMeses({ lixo: null, 'abc|3': {} }), {});
    assert.deepEqual(migrarMeses(undefined), {});
});

test('prioriza no mes seguinte quem nao participou no mes anterior', () => {
    const mesesSalvos = {
        '2026-08': mesDeAgosto([['Ana', 'Bruno', 'Carla']], '2026-08-01T10:00:00.000Z')
    };

    for (let tentativa = 0; tentativa < 20; tentativa += 1) {
        const setembro = gerarGruposDoMes({
            mes: '2026-09',
            pessoas: PESSOAS,
            tamanhoGrupo: 3,
            mesesSalvos
        });

        assert.deepEqual(
            [...setembro[0].groups[0]].sort(),
            ['Diego', 'Eva', 'Fabio']
        );
    }
});

test('um mes gerado duas vezes conta uma vez so depois da migracao', () => {
    // Ana aparece nas duas versoes antigas de agosto; Bruno so em uma.
    // Sem migracao, Ana contaria 2 participacoes e Bruno 1.
    const mesesSalvos = migrarMeses({
        '2026-08|3': mesDeAgosto([['Ana', 'Carla', 'Diego']], '2026-08-01T10:00:00.000Z'),
        '2026-08|4': mesDeAgosto([['Ana', 'Bruno', 'Eva']], '2026-08-02T10:00:00.000Z')
    });

    const setembro = gerarGruposDoMes({
        mes: '2026-09',
        pessoas: PESSOAS,
        tamanhoGrupo: 3,
        mesesSalvos
    });

    // Restou so a versao de 02/08 (Ana, Bruno, Eva): quem nao estava nela vem primeiro.
    assert.deepEqual([...setembro[0].groups[0]].sort(), ['Carla', 'Diego', 'Fabio']);
});

test('gerar de novo o mesmo mes ignora a versao anterior dele no historico', () => {
    const mesesSalvos = {
        '2026-09': {
            month: '2026-09',
            groupSize: 3,
            weekGroups: [{ date: '2026-09-04', groups: [['Ana', 'Bruno', 'Carla']] }]
        }
    };

    const setembro = gerarGruposDoMes({
        mes: '2026-09',
        pessoas: PESSOAS,
        tamanhoGrupo: 3,
        mesesSalvos
    });

    assert.equal(setembro.length, 4);
    assert.equal(new Set(setembro.flatMap(semana => semana.groups.flat()).slice(0, 6)).size, 6);
});
