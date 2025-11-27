const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config(); // Carregar variáveis de ambiente localmente

// Configuração da conexão (usa DATABASE_URL do .env ou ambiente)
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Testar conexão
pool.connect((err, client, release) => {
    if (err) {
        return console.error('Erro ao adquirir cliente do pool', err.stack);
    }
    console.log('Conectado ao banco de dados PostgreSQL.');
    release();
    initDb();
});

async function initDb() {
    const schemaPath = path.resolve(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    try {
        await pool.query(schema);
        console.log('Schema verificado/criado com sucesso.');
        await createDefaultAdmin();
        // checkMigrations(); // Migrações manuais podem não ser necessárias se o schema estiver atualizado
    } catch (err) {
        console.error('Erro ao inicializar DB:', err);
    }
}

async function createDefaultAdmin() {
    const bcrypt = require('bcrypt');
    const login = 'admin';

    try {
        const res = await pool.query("SELECT id FROM usuarios WHERE login = $1", [login]);
        if (res.rows.length === 0) {
            const senha = 'admin';
            const saltRounds = 10;
            const hash = await bcrypt.hash(senha, saltRounds);

            await pool.query("INSERT INTO usuarios (nome, login, senha_hash, perfil) VALUES ($1, $2, $3, $4)",
                ['Administrador', login, hash, 'admin']);
            console.log('Usuário admin padrão criado.');
        }
    } catch (err) {
        console.error('Erro ao criar admin:', err);
    }
}

// Wrapper para compatibilidade ou uso direto
module.exports = {
    query: (text, params) => pool.query(text, params),
    pool: pool
};
