const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const db = require('../database/db');
const { isAuthenticated, isAdmin } = require('../middleware/auth');

// Página de Login
router.get('/login', (req, res) => {
    res.render('login', { layout: false, error: null });
});

// Processar Login
router.post('/login', async (req, res) => {
    const { login, senha } = req.body;

    try {
        const result = await db.query("SELECT * FROM usuarios WHERE login = $1", [login]);
        const user = result.rows[0];

        if (!user) return res.render('login', { layout: false, error: 'Usuário ou senha inválidos.' });

        const match = await bcrypt.compare(senha, user.senha_hash);
        if (match) {
            req.session.user = {
                id: user.id,
                nome: user.nome,
                login: user.login,
                perfil: user.perfil
            };
            res.redirect('/');
        } else {
            res.render('login', { layout: false, error: 'Usuário ou senha inválidos.' });
        }
    } catch (err) {
        res.render('login', { layout: false, error: 'Erro no servidor.' });
    }
});

// Logout
router.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
});

// --- Gestão de Usuários (Apenas Admin) ---

// Listar Usuários
router.get('/usuarios', isAuthenticated, isAdmin, async (req, res) => {
    try {
        const result = await db.query("SELECT id, nome, login, perfil FROM usuarios");
        res.render('layout', { body: '', page: 'usuarios', user: req.session.user }, (err, html) => {
            res.render('usuarios/list', { usuarios: result.rows }, (err, pageHtml) => {
                res.render('layout', { body: pageHtml, page: 'usuarios', user: req.session.user });
            });
        });
    } catch (err) {
        res.send("Erro ao buscar usuários");
    }
});

// Form Novo Usuário
router.get('/usuarios/novo', isAuthenticated, isAdmin, (req, res) => {
    res.render('layout', { body: '', page: 'usuarios', user: req.session.user }, (err, html) => {
        res.render('usuarios/add', {}, (err, pageHtml) => {
            res.render('layout', { body: pageHtml, page: 'usuarios', user: req.session.user });
        });
    });
});

// Salvar Novo Usuário
router.post('/usuarios', isAuthenticated, isAdmin, async (req, res) => {
    const { nome, login, senha, perfil } = req.body;
    const saltRounds = 10;

    try {
        const hash = await bcrypt.hash(senha, saltRounds);
        const sql = "INSERT INTO usuarios (nome, login, senha_hash, perfil) VALUES ($1, $2, $3, $4)";
        await db.query(sql, [nome, login, hash, perfil]);
        res.redirect('/usuarios');
    } catch (err) {
        res.send("Erro ao criar usuário (Login já existe?)");
    }
});

// Excluir Usuário
router.delete('/usuarios/:id', isAuthenticated, isAdmin, async (req, res) => {
    const id = req.params.id;
    if (id == req.session.user.id) return res.send("Não pode excluir a si mesmo.");

    try {
        await db.query("DELETE FROM usuarios WHERE id = $1", [id]);
        res.redirect('/usuarios');
    } catch (err) {
        res.send("Erro ao excluir usuário");
    }
});

// Form Editar Usuário
router.get('/usuarios/:id/editar', isAuthenticated, isAdmin, async (req, res) => {
    const id = req.params.id;
    try {
        const result = await db.query("SELECT * FROM usuarios WHERE id = $1", [id]);
        const usuario = result.rows[0];
        if (!usuario) return res.send("Usuário não encontrado");

        res.render('layout', { body: '', page: 'usuarios', user: req.session.user }, (err, html) => {
            res.render('usuarios/edit', { usuario }, (err, pageHtml) => {
                res.render('layout', { body: pageHtml, page: 'usuarios', user: req.session.user });
            });
        });
    } catch (err) {
        res.send("Erro ao buscar usuário");
    }
});

// Atualizar Usuário
router.put('/usuarios/:id', isAuthenticated, isAdmin, async (req, res) => {
    const id = req.params.id;
    const { nome, login, senha, perfil } = req.body;
    const saltRounds = 10;

    try {
        if (senha && senha.trim() !== "") {
            const hash = await bcrypt.hash(senha, saltRounds);
            const sql = "UPDATE usuarios SET nome = $1, login = $2, senha_hash = $3, perfil = $4 WHERE id = $5";
            await db.query(sql, [nome, login, hash, perfil, id]);
        } else {
            const sql = "UPDATE usuarios SET nome = $1, login = $2, perfil = $3 WHERE id = $4";
            await db.query(sql, [nome, login, perfil, id]);
        }
        res.redirect('/usuarios');
    } catch (err) {
        res.send("Erro ao atualizar usuário");
    }
});

module.exports = router;
