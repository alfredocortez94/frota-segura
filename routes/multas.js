const express = require('express');
const router = express.Router();
const db = require('../database/db');
const fs = require('fs');
const path = require('path');

// Listar Multas
router.get('/', async (req, res) => {
    const query = req.query.q;
    let sql = `
        SELECT m.*, v.placa, v.modelo, mot.nome as motorista_nome 
        FROM multas m
        JOIN veiculos v ON m.veiculo_id = v.id
        JOIN motoristas mot ON m.motorista_id = mot.id
    `;
    let params = [];

    if (query) {
        sql += " WHERE v.placa ILIKE $1 OR mot.nome ILIKE $1 OR m.descricao ILIKE $1";
        const likeQuery = `%${query}%`;
        params = [likeQuery];
    }

    sql += " ORDER BY m.data_infracao DESC";

    try {
        const result = await db.query(sql, params);
        res.render('multas/list', { multas: result.rows, query }, (err, pageHtml) => {
            if (err) return res.send("Erro ao renderizar multas");
            res.render('layout', { body: pageHtml, page: 'multas' });
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Erro ao listar multas");
    }
});

// Form Nova Multa
router.get('/nova', async (req, res) => {
    try {
        const veiculosRes = await db.query("SELECT * FROM veiculos ORDER BY placa");
        const motoristasRes = await db.query("SELECT * FROM motoristas WHERE ativo = 1 ORDER BY nome");

        res.render('multas/add', { veiculos: veiculosRes.rows, motoristas: motoristasRes.rows }, (err, pageHtml) => {
            if (err) return res.send("Erro ao renderizar formulário");
            res.render('layout', { body: pageHtml, page: 'multas' });
        });
    } catch (err) {
        res.send("Erro ao carregar dados para nova multa");
    }
});

// Salvar Nova Multa
router.post('/', (req, res) => {
    const upload = req.app.locals.upload;
    upload.single('arquivo')(req, res, async (err) => {
        if (err) return res.send("Erro no upload: " + err.message);

        const { veiculo_id, motorista_id, data_infracao, valor, pontos, descricao } = req.body;
        const arquivo_path = req.file ? req.file.filename : null;

        const sql = "INSERT INTO multas (veiculo_id, motorista_id, data_infracao, valor, pontos, descricao, arquivo_path) VALUES ($1, $2, $3, $4, $5, $6, $7)";
        try {
            await db.query(sql, [veiculo_id, motorista_id, data_infracao, valor, pontos, descricao, arquivo_path]);
            res.redirect('/multas');
        } catch (err) {
            res.send("Erro ao salvar multa: " + err.message);
        }
    });
});

// Form Editar Multa
router.get('/:id/editar', async (req, res) => {
    const id = req.params.id;
    try {
        const multaRes = await db.query("SELECT * FROM multas WHERE id = $1", [id]);
        const multa = multaRes.rows[0];
        if (!multa) return res.send("Multa não encontrada");

        const veiculosRes = await db.query("SELECT * FROM veiculos ORDER BY placa");
        const motoristasRes = await db.query("SELECT * FROM motoristas ORDER BY nome");

        res.render('multas/edit', { multa, veiculos: veiculosRes.rows, motoristas: motoristasRes.rows }, (err, pageHtml) => {
            if (err) return res.send("Erro ao renderizar edição");
            res.render('layout', { body: pageHtml, page: 'multas' });
        });
    } catch (err) {
        res.send("Erro ao buscar dados da multa");
    }
});

// Atualizar Multa
router.put('/:id', (req, res) => {
    const id = req.params.id;
    const upload = req.app.locals.upload;

    upload.single('arquivo')(req, res, async (err) => {
        if (err) return res.send("Erro no upload: " + err.message);

        const { veiculo_id, motorista_id, data_infracao, valor, pontos, descricao, status_pagamento } = req.body;
        let sql = "UPDATE multas SET veiculo_id=$1, motorista_id=$2, data_infracao=$3, valor=$4, pontos=$5, descricao=$6, status_pagamento=$7 WHERE id=$8";
        let params = [veiculo_id, motorista_id, data_infracao, valor, pontos, descricao, status_pagamento, id];

        if (req.file) {
            sql = "UPDATE multas SET veiculo_id=$1, motorista_id=$2, data_infracao=$3, valor=$4, pontos=$5, descricao=$6, status_pagamento=$7, arquivo_path=$8 WHERE id=$9";
            params = [veiculo_id, motorista_id, data_infracao, valor, pontos, descricao, status_pagamento, req.file.filename, id];
        }

        try {
            await db.query(sql, params);
            res.redirect('/multas');
        } catch (err) {
            res.send("Erro ao atualizar multa");
        }
    });
});

// Excluir Multa
router.delete('/:id', async (req, res) => {
    const id = req.params.id;

    try {
        const rowRes = await db.query("SELECT arquivo_path FROM multas WHERE id = $1", [id]);
        const row = rowRes.rows[0];

        if (row && row.arquivo_path) {
            const filePath = path.join(__dirname, '../public/uploads', row.arquivo_path);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }

        await db.query("DELETE FROM multas WHERE id = $1", [id]);
        res.redirect('/multas');
    } catch (err) {
        res.send("Erro ao excluir multa");
    }
});

module.exports = router;
