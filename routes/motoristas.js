const express = require('express');
const router = express.Router();
const db = require('../database/db');

// Listar Motoristas
router.get('/', async (req, res) => {
    const query = req.query.q;
    let sql = "SELECT * FROM motoristas";
    let params = [];

    if (query) {
        sql += " WHERE nome ILIKE $1 OR cnh ILIKE $1";
        const likeQuery = `%${query}%`;
        params = [likeQuery];
    }

    // Always order by nome, regardless of search query
    sql += " ORDER BY nome";

    try {
        const result = await db.query(sql, params);
        res.render('motoristas/list', { motoristas: result.rows, query }, (err, pageHtml) => {
            if (err) return res.send("Erro ao renderizar motoristas");
            res.render('layout', { body: pageHtml, page: 'motoristas' });
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Erro ao listar motoristas");
    }
});

// Form Novo Motorista
router.get('/novo', (req, res) => {
    res.render('layout', { body: '', page: 'motoristas' }, (err, html) => {
        res.render('motoristas/add', {}, (err, pageHtml) => {
            res.render('layout', { body: pageHtml, page: 'motoristas' });
        });
    });
});

// Salvar Novo Motorista
router.post('/', async (req, res) => {
    const { nome, cnh, validade_cnh } = req.body;
    const sql = "INSERT INTO motoristas (nome, cnh, validade_cnh) VALUES ($1, $2, $3)";
    try {
        await db.query(sql, [nome, cnh, validade_cnh]);
        res.redirect('/motoristas');
    } catch (err) {
        res.send("Erro ao salvar motorista: " + err.message);
    }
});

// Form Editar Motorista
router.get('/:id/editar', async (req, res) => {
    const id = req.params.id;
    try {
        const result = await db.query("SELECT * FROM motoristas WHERE id = $1", [id]);
        const motorista = result.rows[0];
        if (!motorista) return res.send("Motorista não encontrado");

        res.render('layout', { body: '', page: 'motoristas' }, (err, html) => {
            res.render('motoristas/edit', { motorista }, (err, pageHtml) => {
                res.render('layout', { body: pageHtml, page: 'motoristas' });
            });
        });
    } catch (err) {
        res.send("Erro ao buscar motorista");
    }
});

// Atualizar Motorista
router.put('/:id', async (req, res) => {
    const id = req.params.id;
    const { nome, cnh, validade_cnh, ativo } = req.body;
    const sql = "UPDATE motoristas SET nome = $1, cnh = $2, validade_cnh = $3, ativo = $4 WHERE id = $5";
    try {
        await db.query(sql, [nome, cnh, validade_cnh, ativo, id]);
        res.redirect('/motoristas');
    } catch (err) {
        res.send("Erro ao atualizar motorista");
    }
});

// Excluir Motorista
router.delete('/:id', async (req, res) => {
    const id = req.params.id;
    try {
        await db.query("DELETE FROM motoristas WHERE id = $1", [id]);
        res.redirect('/motoristas');
    } catch (err) {
        res.send("Erro ao excluir motorista");
    }
});

module.exports = router;
