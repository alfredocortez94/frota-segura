-- Tabela de Veículos
CREATE TABLE IF NOT EXISTS veiculos (
    id SERIAL PRIMARY KEY,
    placa VARCHAR(20) UNIQUE,
    modelo VARCHAR(100),
    marca VARCHAR(100),
    ano INTEGER,
    cor VARCHAR(50),
    renavam VARCHAR(50),
    status VARCHAR(20) DEFAULT 'disponivel', -- disponivel, em_rota, manutencao
    km_atual INTEGER,
    km_proxima_troca_oleo INTEGER DEFAULT 0
);

-- Tabela de Motoristas
CREATE TABLE IF NOT EXISTS motoristas (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100),
    cnh VARCHAR(20) UNIQUE,
    validade_cnh VARCHAR(20), -- Pode ser DATE se quiser mais rigor
    ativo INTEGER DEFAULT 1 -- 1 = ativo, 0 = inativo
);

-- Tabela de Movimentações (Saída/Chegada)
CREATE TABLE IF NOT EXISTS movimentacoes (
    id SERIAL PRIMARY KEY,
    veiculo_id INTEGER REFERENCES veiculos(id),
    motorista_id INTEGER REFERENCES motoristas(id),
    data_saida TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    km_saida INTEGER,
    destino VARCHAR(200),
    data_chegada TIMESTAMP,
    km_chegada INTEGER,
    observacoes TEXT,
    fotos_avaria TEXT -- Caminho do arquivo
);

-- Tabela de Abastecimentos
CREATE TABLE IF NOT EXISTS abastecimentos (
    id SERIAL PRIMARY KEY,
    veiculo_id INTEGER REFERENCES veiculos(id),
    motorista_id INTEGER REFERENCES motoristas(id),
    data TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    litros REAL,
    valor_total REAL,
    km_momento INTEGER
);

-- Tabela de Documentos (CRLV, Seguro, etc)
CREATE TABLE IF NOT EXISTS documentos (
    id SERIAL PRIMARY KEY,
    veiculo_id INTEGER REFERENCES veiculos(id),
    tipo VARCHAR(50), -- CRLV, Seguro, Manutencao
    arquivo_path TEXT,
    data_upload TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de Usuários (Login)
CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100),
    login VARCHAR(50) UNIQUE,
    senha_hash VARCHAR(255),
    perfil VARCHAR(20) DEFAULT 'operador' -- admin, operador, motorista
);

-- Tabela de Multas
CREATE TABLE IF NOT EXISTS multas (
    id SERIAL PRIMARY KEY,
    veiculo_id INTEGER REFERENCES veiculos(id),
    motorista_id INTEGER REFERENCES motoristas(id),
    data_infracao TIMESTAMP,
    valor REAL,
    pontos INTEGER DEFAULT 0,
    descricao TEXT,
    status_pagamento VARCHAR(20) DEFAULT 'pendente', -- pendente, pago
    arquivo_path TEXT
);
