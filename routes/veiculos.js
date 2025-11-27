const express = require('express');
const router = express.Router();
const db = require('../database/db');

// Listar Veículos
router.get('/', async (req, res) => {
    const query = req.query.q;
    let sql = "SELECT * FROM veiculos";
    let params = [];

    if (query) {
        sql += " WHERE placa ILIKE $1 OR modelo ILIKE $1 OR marca ILIKE $1"; // ILIKE é case-insensitive no Postgres
        const likeQuery = `%${query}%`;
        params = [likeQuery];
    }

    sql += " ORDER BY placa";

    try {
        const result = await db.query(sql, params);
        res.render('veiculos/list', { veiculos: result.rows, query }, (err, pageHtml) => {
            if (err) return res.send("Erro ao renderizar veículos");
            res.render('layout', { body: pageHtml, page: 'veiculos' });
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Erro ao listar veículos");
    }
});

// Form Novo Veículo
router.get('/novo', (req, res) => {
    res.render('layout', { body: '', page: 'veiculos' }, (err, html) => {
        res.render('veiculos/add', {}, (err, pageHtml) => {
            res.render('layout', { body: pageHtml, page: 'veiculos' });
        });
    });
});

// Salvar Novo Veículo
router.post('/', async (req, res) => {
    const { placa, modelo, marca, ano, cor, renavam, km_atual } = req.body;
    const sql = "INSERT INTO veiculos (placa, modelo, marca, ano, cor, renavam, km_atual) VALUES ($1, $2, $3, $4, $5, $6, $7)";
    try {
        await db.query(sql, [placa.toUpperCase(), modelo, marca, ano, cor, renavam, km_atual]);
        res.redirect('/veiculos');
    } catch (err) {
        res.send("Erro ao salvar veículo: " + err.message);
    }
});

// Form Editar Veículo
router.get('/:id/editar', async (req, res) => {
    const id = req.params.id;
    try {
        const veiculoRes = await db.query("SELECT * FROM veiculos WHERE id = $1", [id]);
        const veiculo = veiculoRes.rows[0];
        if (!veiculo) return res.send("Veículo não encontrado");

        const docsRes = await db.query("SELECT * FROM documentos WHERE veiculo_id = $1", [id]);

        res.render('layout', { body: '', page: 'veiculos' }, (err, html) => {
            res.render('veiculos/edit', { veiculo, documentos: docsRes.rows }, (err, pageHtml) => {
                res.render('layout', { body: pageHtml, page: 'veiculos' });
            });
        });
    } catch (err) {
        res.send("Erro ao buscar veículo");
    }
});

// Atualizar Veículo
router.put('/:id', async (req, res) => {
    const id = req.params.id;
    const { placa, modelo, marca, ano, cor, renavam, status } = req.body;
    const sql = "UPDATE veiculos SET placa = $1, modelo = $2, marca = $3, ano = $4, cor = $5, renavam = $6, status = $7 WHERE id = $8";
    try {
        await db.query(sql, [placa.toUpperCase(), modelo, marca, ano, cor, renavam, status, id]);
        res.redirect('/veiculos');
    } catch (err) {
        res.send("Erro ao atualizar veículo");
    }
});

// Excluir Veículo
router.delete('/:id', async (req, res) => {
    const id = req.params.id;
    try {
        await db.query("DELETE FROM veiculos WHERE id = $1", [id]);
        res.redirect('/veiculos');
    } catch (err) {
        res.send("Erro ao excluir veículo");
    }
});

// Upload de Documento
router.post('/:id/documentos', (req, res) => {
    const upload = req.app.locals.upload;
    upload.single('arquivo')(req, res, async (err) => {
        if (err) return res.send("Erro no upload: " + err.message);
        if (!req.file) return res.send("Nenhum arquivo selecionado");

        const veiculo_id = req.params.id;
        const { tipo } = req.body;
        const arquivo_path = req.file.filename;

        const sql = "INSERT INTO documentos (veiculo_id, tipo, arquivo_path) VALUES ($1, $2, $3)";
        try {
            await db.query(sql, [veiculo_id, tipo, arquivo_path]);
            res.redirect(`/veiculos/${veiculo_id}/editar`);
        } catch (err) {
            res.send("Erro ao salvar documento no banco");
        }
    });
});

// Excluir Documento
router.delete('/:id/documentos/:docId', async (req, res) => {
    const docId = req.params.docId;
    const veiculoId = req.params.id;

    try {
        const rowRes = await db.query("SELECT arquivo_path FROM documentos WHERE id = $1", [docId]);
        const row = rowRes.rows[0];

        if (row) {
            const fs = require('fs');
            const path = require('path');
            const filePath = path.join(__dirname, '../public/uploads', row.arquivo_path);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }

        await db.query("DELETE FROM documentos WHERE id = $1", [docId]);
        res.redirect(`/veiculos/${veiculoId}/editar`);
    } catch (err) {
        res.send("Erro ao excluir documento");
    }
});

module.exports = router;
