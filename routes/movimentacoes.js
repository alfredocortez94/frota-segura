const express = require('express');
const router = express.Router();
const db = require('../database/db');

// Menu Principal de Movimentações
router.get('/', (req, res) => {
    res.render('layout', { body: '', page: 'movimentacoes' }, (err, html) => {
        res.render('movimentacoes/index', {}, (err, pageHtml) => {
            res.render('layout', { body: pageHtml, page: 'movimentacoes' });
        });
    });
});

// Form de Saída
router.get('/saida', async (req, res) => {
    // Buscar veículos disponíveis e motoristas ativos
    try {
        const veiculosRes = await db.query("SELECT * FROM veiculos WHERE status = 'disponivel'");
        const motoristasRes = await db.query("SELECT * FROM motoristas WHERE ativo = 1");

        res.render('layout', { body: '', page: 'saida' }, (err, html) => {
            res.render('movimentacoes/saida', { veiculos: veiculosRes.rows, motoristas: motoristasRes.rows }, (err, pageHtml) => {
                res.render('layout', { body: pageHtml, page: 'saida' });
            });
        });
    } catch (err) {
        res.send("Erro ao buscar dados para saída");
    }
});

// Registrar Saída
router.post('/saida', async (req, res) => {
    const { veiculo_id, motorista_id, km_saida, destino } = req.body;

    try {
        // 1. Criar registro de movimentação
        const sqlMov = "INSERT INTO movimentacoes (veiculo_id, motorista_id, km_saida, destino) VALUES ($1, $2, $3, $4)";
        await db.query(sqlMov, [veiculo_id, motorista_id, km_saida, destino]);

        // 2. Atualizar status do veículo para 'em_rota'
        const sqlVeiculo = "UPDATE veiculos SET status = 'em_rota' WHERE id = $1";
        await db.query(sqlVeiculo, [veiculo_id]);

        res.redirect('/');
    } catch (err) {
        res.send("Erro ao registrar saída: " + err.message);
    }
});

// Form de Chegada
router.get('/chegada', async (req, res) => {
    // Buscar movimentações em aberto (sem data_chegada)
    const sql = `
        SELECT m.id, m.km_saida, v.placa, v.modelo, mot.nome as nome_motorista 
        FROM movimentacoes m
        JOIN veiculos v ON m.veiculo_id = v.id
        JOIN motoristas mot ON m.motorista_id = mot.id
        WHERE m.data_chegada IS NULL
    `;

    try {
        const result = await db.query(sql);
        res.render('layout', { body: '', page: 'chegada' }, (err, html) => {
            res.render('movimentacoes/chegada', { movimentacoes: result.rows }, (err, pageHtml) => {
                res.render('layout', { body: pageHtml, page: 'chegada' });
            });
        });
    } catch (err) {
        res.send("Erro ao buscar movimentações");
    }
});

// Registrar Chegada
router.post('/chegada', (req, res) => {
    const upload = req.app.locals.upload;

    upload.single('fotos_avaria')(req, res, async (err) => {
        if (err) return res.send("Erro no upload: " + err.message);

        const { id, km_chegada, observacoes } = req.body;
        const fotos_avaria = req.file ? req.file.filename : null;
        const data_chegada = new Date().toISOString();

        try {
            // 1. Atualizar movimentação
            const sqlMov = "UPDATE movimentacoes SET data_chegada = $1, km_chegada = $2, observacoes = $3, fotos_avaria = $4 WHERE id = $5";
            await db.query(sqlMov, [data_chegada, km_chegada, observacoes, fotos_avaria, id]);

            // 2. Pegar veiculo_id dessa movimentação
            const rowRes = await db.query("SELECT veiculo_id FROM movimentacoes WHERE id = $1", [id]);
            const row = rowRes.rows[0];

            if (row) {
                // 3. Atualizar veículo (status disponivel, km_atual)
                const sqlVeiculo = "UPDATE veiculos SET status = 'disponivel', km_atual = $1 WHERE id = $2";
                await db.query(sqlVeiculo, [km_chegada, row.veiculo_id]);
                res.redirect('/');
            }
        } catch (err) {
            res.send("Erro ao registrar chegada: " + err.message);
        }
    });
});

module.exports = router;
