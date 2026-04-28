const express = require('express');
const router = express.Router();
const db = require('../database');

router.get('/', (req, res) => {
  const { status, busca } = req.query;
  let query = 'SELECT * FROM leads';
  const params = [];
  const conditions = [];

  if (status && status !== 'todos') {
    conditions.push('status = ?');
    params.push(status);
  }
  if (busca) {
    conditions.push('(nome LIKE ? OR email LIKE ? OR empresa LIKE ?)');
    const term = `%${busca}%`;
    params.push(term, term, term);
  }
  if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
  query += ' ORDER BY criado_em DESC';

  const leads = db.prepare(query).all(...params);
  res.json(leads);
});

router.get('/stats', (req, res) => {
  const stats = db.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN status = 'novo' THEN 1 ELSE 0 END) as novos,
      SUM(CASE WHEN status = 'em_contato' THEN 1 ELSE 0 END) as em_contato,
      SUM(CASE WHEN status = 'respondido' THEN 1 ELSE 0 END) as respondidos,
      SUM(CASE WHEN status = 'convertido' THEN 1 ELSE 0 END) as convertidos,
      SUM(CASE WHEN status = 'perdido' THEN 1 ELSE 0 END) as perdidos
    FROM leads
  `).get();
  res.json(stats);
});

router.get('/:id', (req, res) => {
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id);
  if (!lead) return res.status(404).json({ erro: 'Lead não encontrado' });

  const respostas = db.prepare(
    'SELECT * FROM respostas WHERE lead_id = ? ORDER BY criado_em DESC'
  ).all(req.params.id);

  res.json({ ...lead, respostas });
});

router.post('/', (req, res) => {
  const { nome, email, telefone, empresa, origem, mensagem } = req.body;
  if (!nome) return res.status(400).json({ erro: 'Nome é obrigatório' });

  const result = db.prepare(`
    INSERT INTO leads (nome, email, telefone, empresa, origem, mensagem)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(nome, email || null, telefone || null, empresa || null, origem || 'manual', mensagem || null);

  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(lead);
});

router.put('/:id', (req, res) => {
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id);
  if (!lead) return res.status(404).json({ erro: 'Lead não encontrado' });

  const { nome, email, telefone, empresa, origem, mensagem, status } = req.body;
  db.prepare(`
    UPDATE leads SET
      nome = ?, email = ?, telefone = ?, empresa = ?,
      origem = ?, mensagem = ?, status = ?,
      atualizado_em = datetime('now', 'localtime')
    WHERE id = ?
  `).run(
    nome ?? lead.nome,
    email ?? lead.email,
    telefone ?? lead.telefone,
    empresa ?? lead.empresa,
    origem ?? lead.origem,
    mensagem ?? lead.mensagem,
    status ?? lead.status,
    req.params.id
  );

  res.json(db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id));
});

router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM leads WHERE id = ?').run(req.params.id);
  if (!result.changes) return res.status(404).json({ erro: 'Lead não encontrado' });
  res.json({ mensagem: 'Lead removido com sucesso' });
});

module.exports = router;
