const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'database/frota.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    console.log("Verificando tabela veiculos...");
    db.all("PRAGMA table_info(veiculos)", (err, rows) => {
        if (err) {
            console.error("Erro ao ler info da tabela:", err);
            return;
        }

        const hasColumn = rows.some(r => r.name === 'km_proxima_troca_oleo');
        if (hasColumn) {
            console.log("A coluna 'km_proxima_troca_oleo' JÁ EXISTE.");
        } else {
            console.log("A coluna 'km_proxima_troca_oleo' NÃO existe. Adicionando...");
            db.run("ALTER TABLE veiculos ADD COLUMN km_proxima_troca_oleo INTEGER DEFAULT 0", (err) => {
                if (err) {
                    console.error("Erro ao adicionar coluna:", err.message);
                } else {
                    console.log("Sucesso! Coluna adicionada.");
                }
            });
        }
    });
});

db.close();
