const API = '/api';
let leadAtualId = null;

// ── Navigation ──────────────────────────────────────────────────────────────
function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const pageEl = document.getElementById(`page-${page}`);
  if (pageEl) pageEl.classList.add('active');

  const navEl = document.querySelector(`[data-page="${page}"]`);
  if (navEl) navEl.classList.add('active');

  if (page === 'dashboard') carregarDashboard();
  if (page === 'leads') carregarLeads();
  if (page === 'novo-lead') resetFormulario();
}

document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', e => {
    e.preventDefault();
    navigateTo(item.dataset.page);
  });
});

// ── API helpers ──────────────────────────────────────────────────────────────
async function apiFetch(path, opts = {}) {
  const res = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.erro || `Erro ${res.status}`);
  return data;
}

// ── Toast ────────────────────────────────────────────────────────────────────
function toast(msg, tipo = '') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast show ${tipo}`;
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 3000);
}

// ── Dashboard ────────────────────────────────────────────────────────────────
async function carregarDashboard() {
  try {
    const [stats, leads] = await Promise.all([
      apiFetch('/leads/stats'),
      apiFetch('/leads?status=todos'),
    ]);

    document.getElementById('stat-total').textContent = stats.total;
    document.getElementById('stat-novos').textContent = stats.novos;
    document.getElementById('stat-contato').textContent = stats.em_contato;
    document.getElementById('stat-respondidos').textContent = stats.respondidos;
    document.getElementById('stat-convertidos').textContent = stats.convertidos;
    document.getElementById('stat-perdidos').textContent = stats.perdidos;

    const recentes = leads.slice(0, 5);
    document.getElementById('leads-recentes').innerHTML = recentes.length
      ? renderTabela(recentes)
      : '<p class="empty-state">Nenhum lead cadastrado ainda.</p>';
  } catch (e) {
    toast('Erro ao carregar dashboard: ' + e.message, 'error');
  }
}

// ── Leads list ───────────────────────────────────────────────────────────────
async function carregarLeads() {
  const busca = document.getElementById('busca-input')?.value || '';
  const status = document.getElementById('status-filter')?.value || 'todos';
  try {
    const leads = await apiFetch(`/leads?busca=${encodeURIComponent(busca)}&status=${status}`);
    document.getElementById('leads-table-container').innerHTML = leads.length
      ? renderTabela(leads)
      : '<p class="empty-state">Nenhum lead encontrado.</p>';
  } catch (e) {
    toast('Erro ao carregar leads: ' + e.message, 'error');
  }
}

let _buscarTimeout;
function buscarLeads() {
  clearTimeout(_buscarTimeout);
  _buscarTimeout = setTimeout(carregarLeads, 300);
}

function renderTabela(leads) {
  return `
    <table class="leads-table">
      <thead>
        <tr>
          <th>Nome</th>
          <th>Empresa</th>
          <th>Origem</th>
          <th>Status</th>
          <th>Data</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        ${leads.map(l => `
          <tr onclick="verLead(${l.id})">
            <td>
              <div class="lead-name">${escHtml(l.nome)}</div>
              <div class="lead-email">${l.email ? escHtml(l.email) : '—'}</div>
            </td>
            <td>${l.empresa ? escHtml(l.empresa) : '—'}</td>
            <td>${escHtml(l.origem)}</td>
            <td><span class="badge badge-${l.status}">${labelStatus(l.status)}</span></td>
            <td>${formatarData(l.criado_em)}</td>
            <td onclick="event.stopPropagation()">
              <div class="table-actions">
                <button class="btn btn-secondary btn-sm" onclick="editarLead(${l.id})">Editar</button>
                <button class="btn btn-danger btn-sm" onclick="deletarLead(${l.id})">Excluir</button>
              </div>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>`;
}

// ── Lead detail ───────────────────────────────────────────────────────────────
async function verLead(id) {
  leadAtualId = id;
  try {
    const lead = await apiFetch(`/leads/${id}`);
    preencherDetalhe(lead);
    navigateTo('lead-detalhe');
  } catch (e) {
    toast('Erro ao carregar lead: ' + e.message, 'error');
  }
}

function preencherDetalhe(lead) {
  document.getElementById('detalhe-avatar').textContent = lead.nome.charAt(0).toUpperCase();
  document.getElementById('detalhe-nome').textContent = lead.nome;
  document.getElementById('detalhe-empresa').textContent = lead.empresa || '';
  document.getElementById('detalhe-email').textContent = lead.email || '—';
  document.getElementById('detalhe-telefone').textContent = lead.telefone || '—';
  document.getElementById('detalhe-origem').textContent = lead.origem;
  document.getElementById('detalhe-criado').textContent = formatarData(lead.criado_em);

  const msgContainer = document.getElementById('detalhe-mensagem-container');
  if (lead.mensagem) {
    msgContainer.style.display = 'block';
    document.getElementById('detalhe-mensagem').textContent = lead.mensagem;
  } else {
    msgContainer.style.display = 'none';
  }

  const sel = document.getElementById('detalhe-status-select');
  sel.innerHTML = ['novo','em_contato','respondido','convertido','perdido']
    .map(s => `<option value="${s}" ${s === lead.status ? 'selected' : ''}>${labelStatus(s)}</option>`)
    .join('');
  sel.className = `status-select badge badge-${lead.status}`;

  renderRespostas(lead.respostas || []);
}

async function atualizarStatus() {
  const novoStatus = document.getElementById('detalhe-status-select').value;
  try {
    await apiFetch(`/leads/${leadAtualId}`, {
      method: 'PUT',
      body: JSON.stringify({ status: novoStatus }),
    });
    document.getElementById('detalhe-status-select').className = `status-select badge badge-${novoStatus}`;
    toast('Status atualizado!', 'success');
  } catch (e) {
    toast('Erro: ' + e.message, 'error');
  }
}

// ── Respostas ─────────────────────────────────────────────────────────────────
function renderRespostas(respostas) {
  const container = document.getElementById('respostas-lista');
  if (!respostas.length) {
    container.innerHTML = '<p class="empty-state">Nenhuma resposta ainda.</p>';
    return;
  }
  container.innerHTML = respostas.map(r => `
    <div class="resposta-item" id="resp-${r.id}">
      <div class="resposta-item-header">
        <div class="resposta-meta">
          ${r.gerada_por_ia ? '<span class="badge" style="background:#ede9fe;color:#7c3aed;">🤖 IA</span>' : '<span class="badge" style="background:#f0fdf4;color:#15803d;">✍️ Manual</span>'}
          <span>${formatarData(r.criado_em)}</span>
          ${r.enviada ? '<span class="badge" style="background:#dcfce7;color:#15803d;">✓ Enviada</span>' : ''}
        </div>
        <button class="btn btn-danger btn-sm" onclick="deletarResposta(${r.id})">Excluir</button>
      </div>
      <div class="resposta-conteudo">${escHtml(r.conteudo)}</div>
      <div class="resposta-actions">
        <button class="btn btn-secondary btn-sm" onclick="copiarResposta(${r.id})">📋 Copiar</button>
        ${!r.enviada ? `<button class="btn btn-primary btn-sm" onclick="marcarEnviada(${r.id})">✓ Marcar como enviada</button>` : ''}
      </div>
    </div>
  `).join('');
}

async function gerarRespostaIA() {
  const btn = document.getElementById('btn-gerar-ia');
  btn.disabled = true;
  btn.textContent = '⏳ Gerando...';
  const tom = document.getElementById('tom-resposta').value;
  const instrucoes_extras = document.getElementById('instrucoes-extras').value;

  try {
    const resp = await apiFetch(`/respostas/gerar/${leadAtualId}`, {
      method: 'POST',
      body: JSON.stringify({ tom, instrucoes_extras }),
    });
    const lead = await apiFetch(`/leads/${leadAtualId}`);
    renderRespostas(lead.respostas || []);
    toast('Resposta gerada com sucesso!', 'success');
    document.getElementById('instrucoes-extras').value = '';
  } catch (e) {
    toast('Erro ao gerar resposta: ' + e.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '🤖 Gerar com IA';
  }
}

async function salvarRespostaManual() {
  const conteudo = document.getElementById('resposta-manual').value.trim();
  if (!conteudo) { toast('Escreva uma resposta antes de salvar.', 'error'); return; }
  try {
    await apiFetch(`/respostas/manual/${leadAtualId}`, {
      method: 'POST',
      body: JSON.stringify({ conteudo }),
    });
    document.getElementById('resposta-manual').value = '';
    const lead = await apiFetch(`/leads/${leadAtualId}`);
    renderRespostas(lead.respostas || []);
    toast('Resposta salva!', 'success');
  } catch (e) {
    toast('Erro: ' + e.message, 'error');
  }
}

async function marcarEnviada(respostaId) {
  try {
    await apiFetch(`/respostas/${respostaId}/marcar-enviada`, { method: 'PATCH' });
    const lead = await apiFetch(`/leads/${leadAtualId}`);
    renderRespostas(lead.respostas || []);
    toast('Marcada como enviada!', 'success');
  } catch (e) {
    toast('Erro: ' + e.message, 'error');
  }
}

async function deletarResposta(respostaId) {
  if (!confirm('Remover esta resposta?')) return;
  try {
    await apiFetch(`/respostas/${respostaId}`, { method: 'DELETE' });
    const lead = await apiFetch(`/leads/${leadAtualId}`);
    renderRespostas(lead.respostas || []);
    toast('Resposta removida.', 'success');
  } catch (e) {
    toast('Erro: ' + e.message, 'error');
  }
}

function copiarResposta(respostaId) {
  const el = document.querySelector(`#resp-${respostaId} .resposta-conteudo`);
  navigator.clipboard.writeText(el.textContent).then(() => toast('Copiado!', 'success'));
}

// ── Form ──────────────────────────────────────────────────────────────────────
function resetFormulario() {
  document.getElementById('lead-id').value = '';
  document.getElementById('form-lead').reset();
  document.getElementById('btn-salvar').textContent = 'Salvar Lead';
  document.querySelector('#page-novo-lead h1').textContent = 'Novo Lead';
}

async function editarLead(id) {
  try {
    const lead = await apiFetch(`/leads/${id}`);
    document.getElementById('lead-id').value = lead.id;
    document.getElementById('f-nome').value = lead.nome || '';
    document.getElementById('f-email').value = lead.email || '';
    document.getElementById('f-telefone').value = lead.telefone || '';
    document.getElementById('f-empresa').value = lead.empresa || '';
    document.getElementById('f-origem').value = lead.origem || 'manual';
    document.getElementById('f-status').value = lead.status || 'novo';
    document.getElementById('f-mensagem').value = lead.mensagem || '';
    document.getElementById('btn-salvar').textContent = 'Atualizar Lead';
    document.querySelector('#page-novo-lead h1').textContent = 'Editar Lead';
    navigateTo('novo-lead');
  } catch (e) {
    toast('Erro ao carregar lead: ' + e.message, 'error');
  }
}

function editarLeadAtual() { editarLead(leadAtualId); }

async function salvarLead(e) {
  e.preventDefault();
  const id = document.getElementById('lead-id').value;
  const payload = {
    nome: document.getElementById('f-nome').value,
    email: document.getElementById('f-email').value,
    telefone: document.getElementById('f-telefone').value,
    empresa: document.getElementById('f-empresa').value,
    origem: document.getElementById('f-origem').value,
    status: document.getElementById('f-status').value,
    mensagem: document.getElementById('f-mensagem').value,
  };

  try {
    if (id) {
      await apiFetch(`/leads/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      toast('Lead atualizado!', 'success');
    } else {
      await apiFetch('/leads', { method: 'POST', body: JSON.stringify(payload) });
      toast('Lead criado!', 'success');
    }
    resetFormulario();
    navigateTo('leads');
  } catch (e) {
    toast('Erro ao salvar: ' + e.message, 'error');
  }
}

function cancelarFormulario() {
  resetFormulario();
  navigateTo('leads');
}

async function deletarLead(id) {
  if (!confirm('Excluir este lead permanentemente?')) return;
  try {
    await apiFetch(`/leads/${id}`, { method: 'DELETE' });
    toast('Lead excluído.', 'success');
    carregarLeads();
  } catch (e) {
    toast('Erro: ' + e.message, 'error');
  }
}

async function deletarLeadAtual() {
  if (!confirm('Excluir este lead e todas as respostas?')) return;
  try {
    await apiFetch(`/leads/${leadAtualId}`, { method: 'DELETE' });
    toast('Lead excluído.', 'success');
    navigateTo('leads');
  } catch (e) {
    toast('Erro: ' + e.message, 'error');
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function labelStatus(s) {
  return { novo: 'Novo', em_contato: 'Em Contato', respondido: 'Respondido', convertido: 'Convertido', perdido: 'Perdido' }[s] || s;
}

function formatarData(str) {
  if (!str) return '—';
  return new Date(str).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' });
}

function escHtml(str) {
  if (!str) return '';
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ── Init ──────────────────────────────────────────────────────────────────────
carregarDashboard();
