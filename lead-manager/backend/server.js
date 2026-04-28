require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const path = require('path');

const leadsRouter = require('./routes/leads');
const respostasRouter = require('./routes/respostas');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

app.use('/api/leads', leadsRouter);
app.use('/api/respostas', respostasRouter);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.listen(PORT, () => {
  console.log(`\n Lead Manager rodando em http://localhost:${PORT}`);
  console.log(` API disponível em http://localhost:${PORT}/api`);
  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn('\n AVISO: ANTHROPIC_API_KEY não configurada. Respostas automáticas com IA não funcionarão.');
    console.warn(' Copie .env.example para .env e adicione sua chave.\n');
  }
});
