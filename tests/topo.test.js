import test from 'node:test';
import assert from 'node:assert/strict';

import { situacaoDoBackup } from '../src/dados.js';
import { datasDaPessoa, proximoCafe, textoDosGrupos } from '../src/grupos.js';

const MESES = {
    '2026-11': { month: '2026-11', weekGroups: [{ date: '2026-11-27', groups: [['Ana', 'Bruno']] }] },
    '2026-12': {
        month: '2026-12',
        weekGroups: [
            { date: '2026-12-04', groups: [['Carla', 'Ana']] },
            { date: '2026-12-11', groups: [['Bruno', 'Diego', 'Eva']] }
        ]
    }
};

test('monta o texto para colar na conversa', () => {
    const texto = textoDosGrupos(MESES['2026-12'].weekGroups, 'Dezembro de 2026');

    assert.equal(texto, [
        '☕ Café de sexta · Dezembro de 2026',
        '',
        '• 04/12 · Carla e Ana',
        '• 11/12 · Bruno, Diego e Eva'
    ].join('\n'));
});

test('encontra o proximo cafe olhando todos os meses', () => {
    assert.equal(proximoCafe(MESES, '2026-12-05').date, '2026-12-11');
    assert.equal(proximoCafe(MESES, '2026-11-01').date, '2026-11-27');
    assert.equal(proximoCafe(MESES, '2026-12-12'), null);
});

test('lista as datas de uma pessoa em ordem', () => {
    assert.deepEqual(datasDaPessoa(MESES, 'Ana'), ['2026-11-27', '2026-12-04']);
    assert.deepEqual(datasDaPessoa(MESES, 'Ninguem'), []);
});

test('avisa quando o backup esta faltando ou desatualizado', () => {
    const agora = new Date('2026-12-09T12:00:00Z');

    assert.deepEqual(situacaoDoBackup({ updatedAt: '2026-12-01T00:00:00Z' }, agora), { texto: 'Sem backup', alerta: true });
    assert.deepEqual(
        situacaoDoBackup({ updatedAt: '2026-12-08T00:00:00Z', lastBackupAt: '2026-12-01T00:00:00Z' }, agora),
        { texto: 'Alterações sem backup', alerta: true }
    );
    assert.deepEqual(
        situacaoDoBackup({ updatedAt: '2026-12-09T10:00:00Z', lastBackupAt: '2026-12-09T10:00:00Z' }, agora),
        { texto: 'Backup hoje', alerta: false }
    );
    assert.deepEqual(
        situacaoDoBackup({ updatedAt: '2026-11-01T00:00:00Z', lastBackupAt: '2026-11-01T00:00:00Z' }, agora),
        { texto: 'Backup há 38 dias', alerta: true }
    );
});
