const express = require('express');
const router = express.Router();
const Anthropic = require('@anthropic-ai/sdk');
const db = require('../database');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

router.post('/gerar/:leadId', async (req, res) => {
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.leadId);
  if (!lead) return res.status(404).json({ erro: 'Lead não encontrado' });

  const { tom = 'profissional', instrucoes_extras = '' } = req.body;

  const historico = db.prepare(
    'SELECT conteudo, criado_em FROM respostas WHERE lead_id = ? ORDER BY criado_em ASC LIMIT 5'
  ).all(req.params.leadId);

  const contextoHistorico = historico.length
    ? `\nHistórico de respostas anteriores:\n${historico.map(r => `- ${r.conteudo.substring(0, 100)}...`).join('\n')}`
    : '';

  const prompt = `Você é um assistente de vendas/atendimento. Gere uma resposta personalizada para este lead.

Dados do lead:
- Nome: ${lead.nome}
- Empresa: ${lead.empresa || 'Não informado'}
- Email: ${lead.email || 'Não informado'}
- Origem: ${lead.origem}
- Status atual: ${lead.status}
- Mensagem/contexto: ${lead.mensagem || 'Sem mensagem específica'}
${contextoHistorico}

Tom desejado: ${tom}
${instrucoes_extras ? `Instruções adicionais: ${instrucoes_extras}` : ''}

Gere uma resposta adequada, personalizada e profissional. Seja conciso e direto. Não inclua assunto de email, apenas o corpo da mensagem.`;

  try {
    const message = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    });

    const conteudo = message.content[0].text;

    const result = db.prepare(`
      INSERT INTO respostas (lead_id, conteudo, gerada_por_ia)
      VALUES (?, ?, 1)
    `).run(req.params.leadId, conteudo);

    db.prepare(`
      UPDATE leads SET status = 'respondido', atualizado_em = datetime('now', 'localtime')
      WHERE id = ? AND status = 'novo'
    `).run(req.params.leadId);

    res.json({
      id: result.lastInsertRowid,
      lead_id: parseInt(req.params.leadId),
      conteudo,
      gerada_por_ia: true,
      enviada: false,
    });
  } catch (err) {
    console.error('Erro ao gerar resposta com IA:', err.message);
    res.status(500).json({ erro: 'Falha ao gerar resposta com IA', detalhe: err.message });
  }
});

router.post('/manual/:leadId', (req, res) => {
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.leadId);
  if (!lead) return res.status(404).json({ erro: 'Lead não encontrado' });

  const { conteudo } = req.body;
  if (!conteudo) return res.status(400).json({ erro: 'Conteúdo é obrigatório' });

  const result = db.prepare(`
    INSERT INTO respostas (lead_id, conteudo, gerada_por_ia)
    VALUES (?, ?, 0)
  `).run(req.params.leadId, conteudo);

  db.prepare(`
    UPDATE leads SET status = 'respondido', atualizado_em = datetime('now', 'localtime')
    WHERE id = ? AND status = 'novo'
  `).run(req.params.leadId);

  res.status(201).json({
    id: result.lastInsertRowid,
    lead_id: parseInt(req.params.leadId),
    conteudo,
    gerada_por_ia: false,
    enviada: false,
  });
});

router.patch('/:id/marcar-enviada', (req, res) => {
  const result = db.prepare(
    'UPDATE respostas SET enviada = 1 WHERE id = ?'
  ).run(req.params.id);

  if (!result.changes) return res.status(404).json({ erro: 'Resposta não encontrada' });

  const resposta = db.prepare('SELECT * FROM respostas WHERE id = ?').get(req.params.id);
  db.prepare(`
    UPDATE leads SET status = 'em_contato', atualizado_em = datetime('now', 'localtime')
    WHERE id = ? AND status NOT IN ('convertido', 'perdido')
  `).run(resposta.lead_id);

  res.json({ mensagem: 'Marcada como enviada' });
});

router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM respostas WHERE id = ?').run(req.params.id);
  if (!result.changes) return res.status(404).json({ erro: 'Resposta não encontrada' });
  res.json({ mensagem: 'Resposta removida' });
});

module.exports = router;
