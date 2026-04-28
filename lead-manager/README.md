# Lead Manager

App web para organizar leads e gerar respostas automáticas com Claude AI.

## Funcionalidades

- Dashboard com estatísticas (total, novos, em contato, respondidos, convertidos, perdidos)
- Cadastrar, editar e excluir leads com campos: nome, email, telefone, empresa, origem, status, mensagem
- Busca e filtro de leads por status
- **Resposta automática com IA** (Claude claude-sonnet-4-6) — escolha o tom (profissional, amigável, formal, descontraído, persuasivo) e instrucões extras
- Resposta manual
- Histórico de respostas com indicação de enviadas
- Atualização de status direto no detalhe do lead

## Como rodar

```bash
cd lead-manager

# 1. Instalar dependências
npm install

# 2. Configurar a chave da API
cp .env.example .env
# Edite .env e adicione sua ANTHROPIC_API_KEY

# 3. Iniciar
npm start
# Acesse http://localhost:3000
```

## Stack

- **Backend:** Node.js + Express
- **Banco de dados:** SQLite (better-sqlite3)
- **IA:** Anthropic SDK (Claude claude-sonnet-4-6)
- **Frontend:** HTML + CSS + JavaScript puro
