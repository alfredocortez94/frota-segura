const express = require('express');
const router = express.Router();
const db = require('../database/db');

// Listar Abastecimentos
router.get('/', async (req, res) => {
    const sql = `
        SELECT a.*, v.placa, v.modelo, m.nome as nome_motorista 
        FROM abastecimentos a
        JOIN veiculos v ON a.veiculo_id = v.id
        JOIN motoristas m ON a.motorista_id = m.id
        ORDER BY a.data DESC
    `;

    try {
        const result = await db.query(sql);
        const rows = result.rows;

        // Calcular média para cada registro (simplificado)
        const abastecimentosComMedia = rows.map((atual, index) => {
            // Procurar o abastecimento anterior DO MESMO VEÍCULO na lista
            const anterior = rows.slice(index + 1).find(r => r.veiculo_id === atual.veiculo_id);

            let media = null;
            if (anterior) {
                const kmPercorrido = atual.km_momento - anterior.km_momento;
                if (kmPercorrido > 0 && atual.litros > 0) {
                    media = (kmPercorrido / atual.litros).toFixed(2);
                }
            }
            return { ...atual, media };
        });

        res.render('layout', { body: '', page: 'abastecimentos' }, (err, html) => {
            res.render('abastecimentos/list', { abastecimentos: abastecimentosComMedia }, (err, pageHtml) => {
                res.render('layout', { body: pageHtml, page: 'abastecimentos' });
            });
        });
    } catch (err) {
        res.send("Erro ao buscar abastecimentos");
    }
});

// Form Novo Abastecimento
router.get('/novo', async (req, res) => {
    try {
        const veiculosRes = await db.query("SELECT * FROM veiculos ORDER BY placa");
        const motoristasRes = await db.query("SELECT * FROM motoristas WHERE ativo = 1 ORDER BY nome");

        res.render('layout', { body: '', page: 'abastecimentos' }, (err, html) => {
            res.render('abastecimentos/add', { veiculos: veiculosRes.rows, motoristas: motoristasRes.rows }, (err, pageHtml) => {
                res.render('layout', { body: pageHtml, page: 'abastecimentos' });
            });
        });
    } catch (err) {
        res.send("Erro ao carregar formulário");
    }
});

// Salvar Abastecimento
router.post('/', async (req, res) => {
    const { veiculo_id, motorista_id, litros, valor_total, km_momento } = req.body;

    try {
        const sql = "INSERT INTO abastecimentos (veiculo_id, motorista_id, litros, valor_total, km_momento) VALUES ($1, $2, $3, $4, $5)";
        await db.query(sql, [veiculo_id, motorista_id, litros, valor_total, km_momento]);

        // Atualizar KM do veículo se for maior que o atual
        // Postgres GREATEST(col, val)
        await db.query("UPDATE veiculos SET km_atual = GREATEST(km_atual, $1) WHERE id = $2", [km_momento, veiculo_id]);

        res.redirect('/abastecimentos');
    } catch (err) {
        res.send("Erro ao salvar abastecimento: " + err.message);
    }
});

// Excluir Abastecimento
router.delete('/:id', async (req, res) => {
    const id = req.params.id;
    try {
        await db.query("DELETE FROM abastecimentos WHERE id = $1", [id]);
        res.redirect('/abastecimentos');
    } catch (err) {
        res.send("Erro ao excluir abastecimento");
    }
});

module.exports = router;
