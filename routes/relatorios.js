const express = require('express');
const router = express.Router();
const db = require('../database/db');
const PDFDocument = require('pdfkit-table');

// Página de Seleção de Relatórios
router.get('/', async (req, res) => {
    try {
        const motoristasRes = await db.query("SELECT * FROM motoristas ORDER BY nome");
        const veiculosRes = await db.query("SELECT * FROM veiculos ORDER BY placa");

        res.render('layout', { body: '', page: 'relatorios' }, (err, html) => {
            res.render('relatorios/index', { motoristas: motoristasRes.rows, veiculos: veiculosRes.rows }, (err, pageHtml) => {
                res.render('layout', { body: pageHtml, page: 'relatorios' });
            });
        });
    } catch (err) {
        res.send("Erro ao carregar página de relatórios");
    }
});

// Gerar PDF
router.post('/gerar', (req, res) => {
    const { tipo, motorista_id, veiculo_id, data_inicio, data_fim } = req.body;

    const doc = new PDFDocument({ margin: 30, size: 'A4' });
    const filename = `relatorio_${tipo}_${Date.now()}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    doc.pipe(res);

    // Cabeçalho do PDF
    doc.fontSize(20).text('Frota Segura - Relatório Gerencial', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Período: ${new Date(data_inicio).toLocaleDateString()} a ${new Date(data_fim).toLocaleDateString()}`, { align: 'center' });
    doc.moveDown();

    if (tipo === 'motorista') {
        gerarRelatorioMotorista(doc, motorista_id, data_inicio, data_fim);
    } else if (tipo === 'veiculo') {
        gerarRelatorioVeiculo(doc, veiculo_id, data_inicio, data_fim);
    } else if (tipo === 'abastecimento') {
        gerarRelatorioAbastecimento(doc, data_inicio, data_fim);
    } else {
        doc.text('Tipo de relatório inválido.');
        doc.end();
    }
});

async function gerarRelatorioMotorista(doc, id, inicio, fim) {
    try {
        const motRes = await db.query("SELECT nome FROM motoristas WHERE id = $1", [id]);
        const motorista = motRes.rows[0];

        if (!motorista) { doc.text('Motorista não encontrado'); return doc.end(); }

        doc.fontSize(14).text(`Relatório do Motorista: ${motorista.nome}`);
        doc.moveDown();

        // Movimentações
        const sqlMov = `
            SELECT m.data_saida, m.data_chegada, v.placa, v.modelo, m.destino 
            FROM movimentacoes m 
            JOIN veiculos v ON m.veiculo_id = v.id 
            WHERE m.motorista_id = $1 AND date(m.data_saida) BETWEEN $2 AND $3
            ORDER BY m.data_saida DESC
        `;

        const movRes = await db.query(sqlMov, [id, inicio, fim]);
        const rows = movRes.rows;

        doc.fontSize(12).text('Histórico de Viagens', { underline: true });
        doc.moveDown(0.5);

        if (rows.length > 0) {
            const table = {
                headers: ['Data Saída', 'Veículo', 'Destino', 'Retorno'],
                rows: rows.map(r => [
                    new Date(r.data_saida).toLocaleDateString(),
                    `${r.placa} - ${r.modelo}`,
                    r.destino,
                    r.data_chegada ? new Date(r.data_chegada).toLocaleDateString() : 'Em Rota'
                ])
            };
            doc.table(table, { width: 500 });
        } else {
            doc.text('Nenhuma viagem no período.');
        }

        doc.moveDown();

        // Abastecimentos
        const sqlAbs = `
            SELECT a.data, v.placa, a.litros, a.valor_total 
            FROM abastecimentos a 
            JOIN veiculos v ON a.veiculo_id = v.id 
            WHERE a.motorista_id = $1 AND date(a.data) BETWEEN $2 AND $3
            ORDER BY a.data DESC
        `;

        const absRes = await db.query(sqlAbs, [id, inicio, fim]);
        const rowsAbs = absRes.rows;

        doc.fontSize(12).text('Histórico de Abastecimentos', { underline: true });
        doc.moveDown(0.5);

        if (rowsAbs.length > 0) {
            const tableAbs = {
                headers: ['Data', 'Veículo', 'Litros', 'Valor (R$)'],
                rows: rowsAbs.map(r => [
                    new Date(r.data).toLocaleDateString(),
                    r.placa,
                    `${r.litros.toFixed(2)} L`,
                    `R$ ${r.valor_total.toFixed(2)}`
                ])
            };
            doc.table(tableAbs, { width: 500 });
        } else {
            doc.text('Nenhum abastecimento no período.');
        }
        doc.end();

    } catch (err) {
        doc.text('Erro ao gerar relatório.');
        doc.end();
    }
}

async function gerarRelatorioVeiculo(doc, id, inicio, fim) {
    try {
        const vecRes = await db.query("SELECT placa, modelo FROM veiculos WHERE id = $1", [id]);
        const veiculo = vecRes.rows[0];

        if (!veiculo) { doc.text('Veículo não encontrado'); return doc.end(); }

        doc.fontSize(14).text(`Relatório do Veículo: ${veiculo.placa} - ${veiculo.modelo}`);
        doc.moveDown();

        // Movimentações
        const sqlMov = `
            SELECT m.data_saida, mot.nome, m.km_saida, m.km_chegada 
            FROM movimentacoes m 
            JOIN motoristas mot ON m.motorista_id = mot.id 
            WHERE m.veiculo_id = $1 AND date(m.data_saida) BETWEEN $2 AND $3
            ORDER BY m.data_saida DESC
        `;

        const movRes = await db.query(sqlMov, [id, inicio, fim]);
        const rows = movRes.rows;

        doc.fontSize(12).text('Histórico de Uso', { underline: true });
        doc.moveDown(0.5);

        if (rows.length > 0) {
            const table = {
                headers: ['Data', 'Motorista', 'KM Saída', 'KM Chegada'],
                rows: rows.map(r => [
                    new Date(r.data_saida).toLocaleDateString(),
                    r.nome,
                    r.km_saida,
                    r.km_chegada || '-'
                ])
            };
            doc.table(table, { width: 500 });
        } else {
            doc.text('Nenhuma utilização no período.');
        }

        doc.moveDown();
        doc.end();

    } catch (err) {
        doc.text('Erro ao gerar relatório.');
        doc.end();
    }
}

async function gerarRelatorioAbastecimento(doc, inicio, fim) {
    const sql = `
        SELECT a.data, v.placa, m.nome, a.litros, a.valor_total 
        FROM abastecimentos a 
        JOIN veiculos v ON a.veiculo_id = v.id 
        JOIN motoristas m ON a.motorista_id = m.id 
        WHERE date(a.data) BETWEEN $1 AND $2
        ORDER BY a.data DESC
    `;

    try {
        const result = await db.query(sql, [inicio, fim]);
        const rows = result.rows;

        doc.fontSize(14).text('Relatório Geral de Abastecimentos');
        doc.moveDown();

        if (rows.length > 0) {
            let totalValor = 0;
            let totalLitros = 0;

            const table = {
                headers: ['Data', 'Veículo', 'Motorista', 'Litros', 'Valor'],
                rows: rows.map(r => {
                    totalValor += r.valor_total;
                    totalLitros += r.litros;
                    return [
                        new Date(r.data).toLocaleDateString(),
                        r.placa,
                        r.nome,
                        r.litros.toFixed(2),
                        `R$ ${r.valor_total.toFixed(2)}`
                    ];
                })
            };
            doc.table(table, { width: 500 });

            doc.moveDown();
            doc.fontSize(12).text(`Total Gasto: R$ ${totalValor.toFixed(2)}`, { bold: true });
            doc.text(`Total Litros: ${totalLitros.toFixed(2)} L`, { bold: true });
        } else {
            doc.text('Nenhum registro encontrado no período.');
        }
        doc.end();
    } catch (err) {
        doc.text('Erro ao gerar relatório.');
        doc.end();
    }
}

module.exports = router;
