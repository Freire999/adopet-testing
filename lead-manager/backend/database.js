const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '../leads.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    email TEXT,
    telefone TEXT,
    empresa TEXT,
    origem TEXT DEFAULT 'manual',
    mensagem TEXT,
    status TEXT DEFAULT 'novo' CHECK(status IN ('novo', 'em_contato', 'respondido', 'convertido', 'perdido')),
    criado_em TEXT DEFAULT (datetime('now', 'localtime')),
    atualizado_em TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS respostas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_id INTEGER NOT NULL,
    conteudo TEXT NOT NULL,
    gerada_por_ia INTEGER DEFAULT 0,
    enviada INTEGER DEFAULT 0,
    criado_em TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE
  );
`);

module.exports = db;
