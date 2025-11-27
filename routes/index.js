const express = require('express');
const router = express.Router();
const db = require('../database/db');

// Helper para transformar db.all em Promise
const dbQuery = (sql) => {
    return new Promise((resolve, reject) => {
        db.all(sql, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
};

// Dashboard
router.get('/', async (req, res) => {
    try {
        const results = await Promise.all([
            dbQuery("SELECT COUNT(*) as count FROM veiculos"), // 0: Total
            dbQuery("SELECT COUNT(*) as count FROM veiculos WHERE status = 'disponivel'"), // 1: Disponiveis
            dbQuery("SELECT COUNT(*) as count FROM veiculos WHERE status = 'em_rota'"), // 2: Em Rota
            dbQuery("SELECT COUNT(*) as count FROM veiculos WHERE status = 'manutencao'"), // 3: Manutencao
            dbQuery(`
                SELECT v.modelo, v.placa, v.km_atual, v.km_proxima_troca_oleo 
                FROM veiculos v 
                ORDER BY (v.km_proxima_troca_oleo - v.km_atual) ASC 
                LIMIT 5
            `), // 4: Proximas Trocas
            dbQuery(`
                SELECT v.placa, SUM(a.valor_total) as total 
                FROM abastecimentos a 
                JOIN veiculos v ON a.veiculo_id = v.id 
                WHERE date(a.data) >= date('now', '-30 days') 
                GROUP BY v.id 
                ORDER BY total DESC 
                LIMIT 5
            `), // 5: Top Gastos
            dbQuery(`
                SELECT strftime('%Y-%m', data) as mes, SUM(valor_total) as total 
                FROM abastecimentos 
                WHERE date(data) >= date('now', '-6 months') 
                GROUP BY mes 
                ORDER BY mes ASC
            `) // 6: Gastos Mensais
        ]);

        const stats = {
            total: results[0][0].count,
            disponiveis: results[1][0].count,
            emRota: results[2][0].count,
            manutencao: results[3][0].count
        };

        const proximasTrocas = results[4];
        const charts = {
            topGastos: results[5],
            gastosMensais: results[6]
        };

        // Renderiza primeiro o conteúdo (index)
        res.render('index', {
            totalVeiculos: stats.total,
            veiculosDisponiveis: stats.disponiveis,
            veiculosEmRota: stats.emRota,
            veiculosManutencao: stats.manutencao,
            proximasTrocas,
            charts
        }, (err, pageHtml) => {
            if (err) {
                console.error('Erro ao renderizar index:', err);
                return res.status(500).send('Erro ao carregar dashboard.');
            }
            // Depois renderiza o layout com o conteúdo
            res.render('layout', { body: pageHtml, page: 'dashboard', user: req.session.user });
        });

    } catch (err) {
        console.error('Erro no Dashboard:', err);
        res.status(500).send('Erro interno do servidor.');
    }
});

module.exports = router;
